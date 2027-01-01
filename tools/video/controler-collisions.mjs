// Contrôle des collisions avant un tournage : membres dans un mur, un meuble, une
// rambarde ou un autre personnage, et petits objets qui traversent une main.
//   node tools/video/controler-collisions.mjs <épisode> [début] [fin] [pas] [profondeur min en m]
// « vus » = points à l'image : 0 veut dire que le défaut reste hors du cadre.
// Variables : CHROMIUM_PATH, ADRESSE (http://127.0.0.1:5173/Projet-zero/).
import { chromium } from "@playwright/test";
const [, , ep, a = "0", z = "79", dt = "0.5", min = "0.012"] = process.argv;
if (!ep) throw new Error("Indiquer le numéro de l’épisode.");
const base = process.env.ADRESSE ?? "http://127.0.0.1:5173/Projet-zero/";
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: [
    "--use-gl=angle",
    "--use-angle=swiftshader",
    "--enable-unsafe-swiftshader",
    "--ignore-gpu-blocklist",
  ],
});
const p = await b.newPage({ viewport: { width: 90, height: 160 } });
p.on("pageerror", (e) => console.log("ERR", e.message));
await p.goto(`${base}episode-${ep}.html`);
await p.waitForFunction(() => window.episode, null, { timeout: 90000 });
const rows = await p.evaluate(
  ([a, z, dt, min]) => {
    const { shot } = window.episode;
    shot.pipeline.render = () => {};
    shot.render(a);
    const V = shot.camera.position.constructor,
      M = shot.camera.matrixWorld.constructor;
    const flat = [];
    for (const [k, v] of Object.entries(shot.people ?? {}))
      (Array.isArray(v) ? v.map((x, i) => [k + i, x]) : [[k, v]]).forEach(
        (e) => e[1]?.root && flat.push(e),
      );
    const roots = new Set(flat.map((e) => e[1].root));
    const inPerson = (o) => {
      for (let q = o; q; q = q.parent) if (roots.has(q)) return true;
      return false;
    };
    let ar = null;
    shot.scene.traverse((o) => {
      if (o.isSkinnedMesh && !inPerson(o) && !ar) {
        let q = o;
        while (q.parent && q.parent !== shot.scene && !q.parent.isCamera)
          q = q.parent;
        ar = q;
      }
    });
    if (ar) {
      flat.push(["adam", { root: ar }]);
      roots.add(ar);
    }
    const fig = flat.map(([name, x]) => {
      const pts = [];
      x.root.traverse((o) => {
        if (
          !o.isSkinnedMesh ||
          !/Peau|Haut|Pantalon|Chauss/.test(o.material.name)
        )
          return;
        const g = o.geometry,
          si = g.attributes.skinIndex,
          sw = g.attributes.skinWeight,
          n = g.attributes.position.count;
        const step = Math.max(1, Math.floor(n / 2600));
        for (let i = 0; i < n; i += step) {
          let bi = 0,
            bw = -1;
          for (let c = 0; c < 4; c++) {
            const w = sw.getComponent(i, c);
            if (w > bw) {
              bw = w;
              bi = si.getComponent(i, c);
            }
          }
          pts.push([o, i, o.skeleton.bones[bi].name]);
        }
      });
      const B = {};
      x.root.traverse((o) => {
        if (o.isBone) B[o.name] = o;
      });
      return { name, root: x.root, pts, B };
    });
    const solids = [];
    shot.scene.traverse((o) => {
      if (
        !o.isMesh ||
        o.isSkinnedMesh ||
        inPerson(o) ||
        !/Box/.test(o.geometry.type)
      )
        return;
      o.geometry.computeBoundingBox();
      let n = o.name;
      for (let q = o.parent; q && q !== shot.scene; q = q.parent)
        n = (q.name || "") + "/" + n;
      const bb = o.geometry.boundingBox.clone();
      if (/Mur de l.escalier|Mur des logements/.test(n)) bb.min.z -= 0.3;
      solids.push({ o, n: n || "?", bb, inv: new M() });
    });
    const smalls = [];
    shot.scene.traverse((o) => {
      if (
        !o.isMesh ||
        o.isSkinnedMesh ||
        o.isInstancedMesh ||
        inPerson(o) ||
        /Box|Plane/.test(o.geometry.type) ||
        !o.geometry.attributes.position ||
        o.geometry.attributes.position.count > 6000
      )
        return;
      if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
      const r = o.geometry.boundingSphere.radius;
      if (r > 0.5) return;
      let n = o.name;
      for (let q = o.parent; q && q !== shot.scene; q = q.parent)
        n = (q.name || "") + "/" + n;
      smalls.push({ o, r, n: n || "?" });
    });
    const acc = {};
    const v = new V(),
      l = new V(),
      n = new V();
    const vis = (o) => {
      for (let q = o; q; q = q.parent) if (!q.visible) return false;
      return true;
    };
    const seg = (p, a, b) => {
      const d = b.clone().sub(a),
        k = Math.max(0, Math.min(1, p.clone().sub(a).dot(d) / d.lengthSq()));
      return p.distanceTo(a.clone().addScaledVector(d, k));
    };
    for (let t = a; t <= z + 1e-6; t += dt) {
      shot.render(t);
      shot.scene.updateMatrixWorld(true);
      const cam = shot.camera;
      cam.updateMatrixWorld();
      const S = solids.filter((s) => vis(s.o));
      for (const s of S) {
        s.inv.copy(s.o.matrixWorld).invert();
        const e = s.o.matrixWorld.elements;
        s.sc = [
          Math.hypot(e[0], e[1], e[2]),
          Math.hypot(e[4], e[5], e[6]),
          Math.hypot(e[8], e[9], e[10]),
        ];
        s.c = s.bb.getCenter(new V()).applyMatrix4(s.o.matrixWorld);
        s.r =
          s.bb
            .getSize(new V())
            .multiply(new V(...s.sc))
            .length() / 2;
      }
      const live = fig.filter((f) => vis(f.root));
      for (const f of live) {
        f.w = f.pts.map(([o, i, bn]) => {
          v.fromBufferAttribute(o.geometry.attributes.position, i);
          o.applyBoneTransform(i, v);
          return [v.clone().applyMatrix4(o.matrixWorld), bn];
        });
        f.root.getWorldPosition((f.at = new V()));
      }
      const note = (k, d, q, bn) => {
        if (
          d < (/main/.test(k) ? 0.003 : min) ||
          (/foot|ball|calf/.test(bn) && d < 0.035)
        )
          return;
        n.copy(q).project(cam);
        const see = n.z < 1 && Math.abs(n.x) < 1 && Math.abs(n.y) < 1;
        const e = (acc[k] ??= []);
        const last = e[e.length - 1];
        const r =
          last && last.t === +t.toFixed(2)
            ? last
            : (e.push({ t: +t.toFixed(2), d: 0, c: 0, s: 0 }), e[e.length - 1]);
        r.c++;
        if (see) r.s++;
        if (d > r.d) {
          r.d = d;
          r.q = [q.x, q.y, q.z].map((x) => +x.toFixed(2));
          r.b = bn;
        }
      };
      for (const f of live)
        for (const [q, bn] of f.w) {
          for (const s of S) {
            if (q.distanceTo(s.c) > s.r) continue;
            l.copy(q).applyMatrix4(s.inv);
            const d = Math.min(
              (l.x - s.bb.min.x) * s.sc[0],
              (s.bb.max.x - l.x) * s.sc[0],
              (l.y - s.bb.min.y) * s.sc[1],
              (s.bb.max.y - l.y) * s.sc[1],
              (l.z - s.bb.min.z) * s.sc[2],
              (s.bb.max.z - l.z) * s.sc[2],
            );
            if (d > 0)
              note(
                f.name +
                  " > " +
                  s.n +
                  " [" +
                  s.c.toArray().map((x) => x.toFixed(1)) +
                  "]",
                d,
                q,
                bn,
              );
          }
        }
      const caps = [
        ["pelvis", "spine_03", 0.1],
        ["spine_03", "neck_01", 0.11],
        ["neck_01", "head", 0.05],
        ["head", null, 0.085],
      ];
      for (const s of "lr")
        caps.push(
          ["upperarm_" + s, "lowerarm_" + s, 0.042],
          ["lowerarm_" + s, "hand_" + s, 0.03],
          ["hand_" + s, "middle_02_" + s, 0.018],
          ["thigh_" + s, "calf_" + s, 0.06],
          ["calf_" + s, "foot_" + s, 0.04],
        );
      const rails = [];
      shot.scene.traverse((o) => {
        if (o.name === "Rambarde" && o.isInstancedMesh) {
          const m = new M();
          for (let i = 0; i < o.count; i++) {
            o.getMatrixAt(i, m);
            m.premultiply(o.matrixWorld);
            rails.push([
              new V(0, -0.5, 0).applyMatrix4(m),
              new V(0, 0.5, 0).applyMatrix4(m),
              Math.hypot(m.elements[0], m.elements[1], m.elements[2]),
            ]);
          }
        }
      });
      const ss = (a, b, c, d) => {
        let best = 9,
          q = null;
        for (let i = 0; i <= 12; i++) {
          const x = a.clone().lerp(b, i / 12);
          const k = seg(x, c, d);
          if (k < best) {
            best = k;
            q = x;
          }
        }
        return [best, q];
      };
      for (const g of live) {
        const k = g.name === "son" ? 0.7 : 1;
        g.caps = caps.flatMap(([x, y, r]) => {
          const A = g.B[x],
            B = y && g.B[y];
          if (!A) return [];
          const pa = A.getWorldPosition(new V());
          const pb = B
            ? B.getWorldPosition(new V())
            : !y
              ? new V(0, 0.12 * k, 0.02)
                  .applyQuaternion(A.getWorldQuaternion(A.quaternion.clone()))
                  .add(pa)
              : null;
          return pb ? [[pa, pb, r * k, x]] : [];
        });
      }
      for (const g of live)
        for (const [pa, pb, r, nm] of g.caps)
          for (const [ra, rb, rr] of rails) {
            if (ra.distanceTo(pa) > 1.6 && rb.distanceTo(pa) > 1.6) continue;
            const [d, q] = ss(pa, pb, ra, rb);
            const e = r * 0.75 + rr - d;
            if (e > 0) note(g.name + " >< rampe." + nm, e, q, nm);
          }
      for (const f of live)
        for (const g of live)
          if (f !== g && f.at.distanceTo(g.at) < 2.2)
            for (const [q, bn] of f.w)
              for (const [pa, pb, r, nm] of g.caps) {
                const d = r - seg(q, pa, pb);
                if (d > 0) note(f.name + " >< " + g.name + "." + nm, d, q, bn);
              }
      // A hook, a handle, a tab: their points must not end up inside a palm or a finger.
      for (const f of live) {
        const hands = [];
        for (const s of "lr") {
          const h = f.B["hand_" + s];
          if (!h) continue;
          const P = (b) => b.getWorldPosition(new V());
          for (const g of ["index", "middle", "ring", "pinky"])
            for (const [x, y, r] of [
              [h, f.B[g + "_01_" + s], 0.011],
              [f.B[g + "_01_" + s], f.B[g + "_02_" + s], 0.006],
              [f.B[g + "_02_" + s], f.B[g + "_03_" + s], 0.005],
            ])
              if (x && y) hands.push([P(x), P(y), r, x.name]);
          const [u, w] = [f.B["thumb_02_" + s], f.B["thumb_03_" + s]];
          if (u && w) hands.push([P(u), P(w), 0.007, u.name]);
        }
        if (!hands.length) continue;
        for (const o of smalls) {
          if (!vis(o.o)) continue;
          o.c = o.o.geometry.boundingSphere.center
            .clone()
            .applyMatrix4(o.o.matrixWorld);
          if (!hands.some((h) => h[0].distanceTo(o.c) < o.r + 0.2)) continue;
          const p = o.o.geometry.attributes.position;
          for (let i = 0; i < p.count; i++) {
            l.fromBufferAttribute(p, i).applyMatrix4(o.o.matrixWorld);
            for (const [x, y, r, nm] of hands) {
              const d = r - seg(l, x, y);
              if (d > 0) note(f.name + " main >< " + o.n, d, l.clone(), nm);
            }
          }
        }
      }
    }
    const out = [];
    for (const [k, e] of Object.entries(acc)) {
      let run = [];
      const flush = () => {
        if (!run.length) return;
        const m = run.reduce((x, y) => (y.d > x.d ? y : x));
        out.push([
          run[0].t,
          `${run[0].t}-${run[run.length - 1].t}  ${k}  max ${(m.d * 100).toFixed(1)}cm @${m.t} ${m.b} ${m.q} pts ${m.c} vus ${Math.max(...run.map((r) => r.s))}`,
        ]);
        run = [];
      };
      for (const r of e) {
        if (run.length && r.t - run[run.length - 1].t > dt * 1.6) flush();
        run.push(r);
      }
      flush();
    }
    return [
      flat
        .map((e) => e[0] + ":" + fig.find((f) => f.name === e[0]).pts.length)
        .join(" ") +
        " | os " +
        Object.keys(fig[0].B).join(" "),
      ...out.sort((x, y) => x[0] - y[0]).map((x) => x[1]),
    ];
  },
  [+a, +z, +dt, +min],
);
console.log(rows.slice(1).join("\n") || "Aucune collision trouvée.");
await b.close();
