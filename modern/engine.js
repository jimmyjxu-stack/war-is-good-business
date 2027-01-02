(function ut() {
  var et = (() => {
    var ct = Object.defineProperty,
      V = Object.getOwnPropertyDescriptor,
      St = Object.getOwnPropertyNames,
      F = Object.prototype.hasOwnProperty,
      _t = (b, P) => {
        for (var o in P) ct(b, o, { get: P[o], enumerable: !0 });
      },
      at = (b, P, o, y) => {
        if ((P && typeof P == "object") || typeof P == "function")
          for (let L of St(P))
            !F.call(b, L) &&
              L !== o &&
              ct(b, L, { get: () => P[L], enumerable: !(y = V(P, L)) || y.enumerable });
        return b;
      },
      G = (b) => at(ct({}, "__esModule", { value: !0 }), b),
      W = {};
    _t(W, {
      TAU: () => gt,
      angleDiff: () => u,
      bloom: () => Q,
      bloomLevels: () => ot,
      bufferOf: () => ee,
      clamp: () => pt,
      createDevice: () => l,
      damp: () => j,
      drawSize: () => ft,
      fade3: () => e,
      fade5: () => n,
      filterNode: () => te,
      fixedSteps: () => Lt,
      frames: () => It,
      gainNode: () => Zt,
      gestures: () => Xt,
      glsl: () => c,
      groundAt: () => q,
      hash2: () => a,
      lerp: () => Z,
      lookView: () => Mt,
      master: () => ne,
      mat: () => r,
      matrices: () => p,
      occlusion: () => Pt,
      panNode: () => he,
      planes: () => Tt,
      rayAt: () => U,
      rng: () => t,
      room: () => de,
      sees: () => Ft,
      slices: () => re,
      slowWatch: () => Rt,
      smooth: () => S,
      store: () => Yt,
      sunView: () => bt,
      toScreen: () => dt,
      valueNoise: () => w,
      vec: () => m,
      voices: () => Kt,
      whiteNoise: () => ie,
    });
    var gt = Math.PI * 2,
      pt = (b, P = 0, o = 1) => (b < P ? P : b > o ? o : b),
      Z = (b, P, o) => b + (P - b) * o,
      S = (b, P, o) => {
        const y = pt((o - b) / (P - b), 0, 1);
        return y * y * (3 - 2 * y);
      },
      j = (b, P, o, y) => b + (P - b) * (1 - Math.exp(-o * y)),
      u = (b, P) => {
        let o = (P - b) % gt;
        return o > Math.PI && (o -= gt), o < -Math.PI && (o += gt), o;
      },
      m = {
        add: (b, P) => [b[0] + P[0], b[1] + P[1], b[2] + P[2]],
        sub: (b, P) => [b[0] - P[0], b[1] - P[1], b[2] - P[2]],
        mul: (b, P) => [b[0] * P, b[1] * P, b[2] * P],
        mad: (b, P, o) => [b[0] + P[0] * o, b[1] + P[1] * o, b[2] + P[2] * o],
        dot: (b, P) => b[0] * P[0] + b[1] * P[1] + b[2] * P[2],
        cross: (b, P) => [b[1] * P[2] - b[2] * P[1], b[2] * P[0] - b[0] * P[2], b[0] * P[1] - b[1] * P[0]],
        len: (b) => Math.hypot(b[0], b[1], b[2]),
        dist: (b, P) => Math.hypot(b[0] - P[0], b[1] - P[1], b[2] - P[2]),
        norm: (b) => {
          const P = Math.hypot(b[0], b[1], b[2]) || 1;
          return [b[0] / P, b[1] / P, b[2] / P];
        },
        lerp: (b, P, o) => [Z(b[0], P[0], o), Z(b[1], P[1], o), Z(b[2], P[2], o)],
      },
      p = (b) => {
        const P = () => b([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
        return {
          ident: () => b([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]),
          mul(o, y, L) {
            const _ = L === o || L === y ? P() : L || P();
            for (let C = 0; C < 4; C++)
              for (let K = 0; K < 4; K++)
                _[C * 4 + K] =
                  o[K] * y[C * 4] +
                  o[4 + K] * y[C * 4 + 1] +
                  o[8 + K] * y[C * 4 + 2] +
                  o[12 + K] * y[C * 4 + 3];
            if (L && _ !== L) {
              for (let C = 0; C < 16; C++) L[C] = _[C];
              return L;
            }
            return _;
          },
          move: (o, y, L) => b([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, o, y, L, 1]),
          scale: (o, y = o, L = o) => b([o, 0, 0, 0, 0, y, 0, 0, 0, 0, L, 0, 0, 0, 0, 1]),
          rotX: (o) => {
            const y = Math.cos(o),
              L = Math.sin(o);
            return b([1, 0, 0, 0, 0, y, L, 0, 0, -L, y, 0, 0, 0, 0, 1]);
          },
          rotY: (o) => {
            const y = Math.cos(o),
              L = Math.sin(o);
            return b([y, 0, -L, 0, 0, 1, 0, 0, L, 0, y, 0, 0, 0, 0, 1]);
          },
          rotZ: (o) => {
            const y = Math.cos(o),
              L = Math.sin(o);
            return b([y, L, 0, 0, -L, y, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
          },
          persp(o, y, L, _) {
            const C = 1 / Math.tan(o / 2),
              K = P();
            return (
              (K[0] = C / y),
              (K[5] = C),
              (K[10] = (_ + L) / (L - _)),
              (K[11] = -1),
              (K[14] = (2 * _ * L) / (L - _)),
              K
            );
          },
          ortho(o, y, L, _, C, K) {
            const z = P();
            return (
              (z[0] = 2 / (y - o)),
              (z[5] = 2 / (_ - L)),
              (z[10] = -2 / (K - C)),
              (z[12] = -(y + o) / (y - o)),
              (z[13] = -(_ + L) / (_ - L)),
              (z[14] = -(K + C) / (K - C)),
              (z[15] = 1),
              z
            );
          },
          look(o, y, L = [0, 1, 0]) {
            const _ = m.norm(m.sub(o, y)),
              C = m.norm(m.cross(L, _)),
              K = m.cross(_, C);
            return b([
              C[0],
              K[0],
              _[0],
              0,
              C[1],
              K[1],
              _[1],
              0,
              C[2],
              K[2],
              _[2],
              0,
              -m.dot(C, o),
              -m.dot(K, o),
              -m.dot(_, o),
              1,
            ]);
          },
          inv(o) {
            const y = P(),
              L = o[0] * o[5] - o[1] * o[4],
              _ = o[0] * o[6] - o[2] * o[4],
              C = o[0] * o[7] - o[3] * o[4],
              K = o[1] * o[6] - o[2] * o[5],
              z = o[1] * o[7] - o[3] * o[5],
              tt = o[2] * o[7] - o[3] * o[6],
              ht = o[8] * o[13] - o[9] * o[12],
              lt = o[8] * o[14] - o[10] * o[12],
              Dt = o[8] * o[15] - o[11] * o[12],
              At = o[9] * o[14] - o[10] * o[13],
              B = o[9] * o[15] - o[11] * o[13],
              kt = o[10] * o[15] - o[11] * o[14],
              $t = L * kt - _ * B + C * At + K * Dt - z * lt + tt * ht,
              xt = $t ? 1 / $t : 0;
            return (
              (y[0] = (o[5] * kt - o[6] * B + o[7] * At) * xt),
              (y[1] = (o[2] * B - o[1] * kt - o[3] * At) * xt),
              (y[2] = (o[13] * tt - o[14] * z + o[15] * K) * xt),
              (y[3] = (o[10] * z - o[9] * tt - o[11] * K) * xt),
              (y[4] = (o[6] * Dt - o[4] * kt - o[7] * lt) * xt),
              (y[5] = (o[0] * kt - o[2] * Dt + o[3] * lt) * xt),
              (y[6] = (o[14] * C - o[12] * tt - o[15] * _) * xt),
              (y[7] = (o[8] * tt - o[10] * C + o[11] * _) * xt),
              (y[8] = (o[4] * B - o[5] * Dt + o[7] * ht) * xt),
              (y[9] = (o[1] * Dt - o[0] * B - o[3] * ht) * xt),
              (y[10] = (o[12] * z - o[13] * C + o[15] * L) * xt),
              (y[11] = (o[9] * C - o[8] * z - o[11] * L) * xt),
              (y[12] = (o[5] * lt - o[4] * At - o[6] * ht) * xt),
              (y[13] = (o[0] * At - o[1] * lt + o[2] * ht) * xt),
              (y[14] = (o[13] * _ - o[12] * K - o[14] * L) * xt),
              (y[15] = (o[8] * K - o[9] * _ + o[10] * L) * xt),
              y
            );
          },
          point: (o, y) => [
            o[0] * y[0] + o[4] * y[1] + o[8] * y[2] + o[12],
            o[1] * y[0] + o[5] * y[1] + o[9] * y[2] + o[13],
            o[2] * y[0] + o[6] * y[1] + o[10] * y[2] + o[14],
          ],
          dir: (o, y) => [
            o[0] * y[0] + o[4] * y[1] + o[8] * y[2],
            o[1] * y[0] + o[5] * y[1] + o[9] * y[2],
            o[2] * y[0] + o[6] * y[1] + o[10] * y[2],
          ],
          apply(o, y, L = 1) {
            const _ = y[0],
              C = y[1],
              K = y[2];
            return [
              o[0] * _ + o[4] * C + o[8] * K + o[12] * L,
              o[1] * _ + o[5] * C + o[9] * K + o[13] * L,
              o[2] * _ + o[6] * C + o[10] * K + o[14] * L,
              o[3] * _ + o[7] * C + o[11] * K + o[15] * L,
            ];
          },
        };
      },
      r = p((b) => new Float32Array(b));
    function t(b) {
      let P = b >>> 0;
      const o = () => {
        P = (P + 1831565813) >>> 0;
        let y = Math.imul(P ^ (P >>> 15), 1 | P);
        return (y = (y + Math.imul(y ^ (y >>> 7), 61 | y)) ^ y), ((y ^ (y >>> 14)) >>> 0) / 4294967296;
      };
      return (
        (o.range = (y, L) => y + (L - y) * o()),
        (o.int = (y, L) => Math.floor(y + (L - y + 1) * o())),
        (o.below = (y) => Math.floor(o() * y)),
        (o.pick = (y) => y[Math.floor(o() * y.length)]),
        (o.chance = (y) => o() < y),
        (o.shuffle = (y) => {
          for (let L = y.length - 1; L > 0; L--) {
            const _ = Math.floor(o() * (L + 1));
            [y[L], y[_]] = [y[_], y[L]];
          }
          return y;
        }),
        Object.defineProperty(o, "state", {
          get: () => P,
          set: (y) => {
            P = y >>> 0;
          },
        }),
        o
      );
    }
    var a = (b, P, o = 0) => {
        let y = Math.imul(b | 0, 374761393) + Math.imul(P | 0, 668265263) + Math.imul(o | 0, 1274126177);
        return (y = Math.imul(y ^ (y >>> 13), 1274126177)), ((y ^ (y >>> 16)) >>> 0) / 4294967296;
      },
      e = (b) => b * b * (3 - 2 * b),
      n = (b) => b * b * b * (b * (b * 6 - 15) + 10),
      w =
        (b = a, P = e) =>
        (o, y, L) => {
          const _ = Math.floor(o),
            C = Math.floor(y),
            K = P(o - _),
            z = P(y - C),
            tt = b(_, C, L),
            ht = b(_ + 1, C, L),
            lt = b(_, C + 1, L),
            Dt = b(_ + 1, C + 1, L),
            At = tt + (ht - tt) * K,
            B = lt + (Dt - lt) * K;
          return At + (B - At) * z;
        },
      R = (b, P) =>
        ({
          [b.SAMPLER_2D]: b.TEXTURE_2D,
          [b.SAMPLER_2D_SHADOW]: b.TEXTURE_2D,
          [b.INT_SAMPLER_2D]: b.TEXTURE_2D,
          [b.UNSIGNED_INT_SAMPLER_2D]: b.TEXTURE_2D,
          [b.SAMPLER_3D]: b.TEXTURE_3D,
          [b.SAMPLER_CUBE]: b.TEXTURE_CUBE_MAP,
          [b.SAMPLER_2D_ARRAY]: b.TEXTURE_2D_ARRAY,
          [b.SAMPLER_2D_ARRAY_SHADOW]: b.TEXTURE_2D_ARRAY,
        })[P] || 0,
      E = (b, P) => {
        const o = +(/0:(\d+)/.exec(b || "") || [])[1];
        return b
          ? o
            ? b +
              `
` +
              P.split(
                `
`,
              )
                .slice(Math.max(0, o - 3), o + 2)
                .map((y, L) => `${Math.max(0, o - 3) + L + 1}: ${y.slice(0, 300)}`).join(`
`)
            : b
          : "";
      };
    function D(b, { head: P, units: o = null, attributes: y = null, blocks: L = null }) {
      const { gl: _ } = b,
        C = _.getExtension("KHR_parallel_shader_compile"),
        K = new Set(),
        z = { head: P, units: o, attributes: y, blocks: L };
      let tt = null,
        ht = 0;
      (b.program = (lt, Dt, At, B) => {
        const { head: kt, units: $t, attributes: xt, blocks: Bt } = { ...z, ...B },
          wt = _.createProgram(),
          Nt = [
            [_.VERTEX_SHADER, Dt],
            [_.FRAGMENT_SHADER, At],
          ].map(([jt, Ct]) => {
            const vt = _.createShader(jt);
            return _.shaderSource(vt, kt + Ct), _.compileShader(vt), _.attachShader(wt, vt), vt;
          });
        for (const jt in xt) _.bindAttribLocation(wt, xt[jt], jt);
        _.linkProgram(wt);
        let qt = null,
          Ut = null;
        const Vt = () => {
            if ((K.delete(Gt), !_.getProgramParameter(wt, _.LINK_STATUS) && !_.isContextLost()))
              throw new Error(
                lt +
                  ": " +
                  Nt.map((vt, zt) => E(_.getShaderInfoLog(vt), kt + (zt ? At : Dt))).join(`
`) +
                  _.getProgramInfoLog(wt),
              );
            for (const vt of Nt) _.deleteShader(vt);
            (qt = {}), (Ut = {});
            let jt = 0;
            _.useProgram(wt);
            const Ct = _.getProgramParameter(wt, _.ACTIVE_UNIFORMS) || 0;
            for (let vt = 0; vt < Ct; vt++) {
              const zt = _.getActiveUniform(wt, vt),
                oe = _.getUniformLocation(wt, zt.name);
              if (!oe) continue;
              const le = zt.name.replace("[0]", ""),
                ce = (qt[le] = { at: oe, type: zt.type, many: zt.size > 1, unit: -1, target: 0 });
              Ut[le] = oe;
              const i = R(_, zt.type);
              i && ((ce.target = i), (ce.unit = $t ? ($t[le] ?? 0) : jt++), _.uniform1i(oe, ce.unit));
            }
            for (const vt in Bt) {
              const zt = _.getUniformBlockIndex(wt, vt);
              zt !== _.INVALID_INDEX && _.uniformBlockBinding(wt, zt, Bt[vt]);
            }
          },
          Gt = {
            name: lt,
            id: wt,
            ready: () => !!qt || !C || !!_.getProgramParameter(wt, C.COMPLETION_STATUS_KHR),
            get u() {
              return qt || Vt(), Ut;
            },
            use() {
              return qt || Vt(), _.useProgram(wt), Gt;
            },
            set(jt) {
              qt || Vt();
              for (const Ct in jt) {
                const vt = qt[Ct],
                  zt = jt[Ct];
                if (vt) {
                  if (vt.unit >= 0) {
                    _.activeTexture(_.TEXTURE0 + vt.unit), _.bindTexture(vt.target, zt);
                    continue;
                  }
                  switch (vt.type) {
                    case _.FLOAT:
                      vt.many ? _.uniform1fv(vt.at, zt) : _.uniform1f(vt.at, zt);
                      break;
                    case _.INT:
                    case _.BOOL:
                      vt.many ? _.uniform1iv(vt.at, zt) : _.uniform1i(vt.at, zt);
                      break;
                    case _.FLOAT_VEC2:
                      _.uniform2fv(vt.at, zt);
                      break;
                    case _.FLOAT_VEC3:
                      _.uniform3fv(vt.at, zt);
                      break;
                    case _.FLOAT_VEC4:
                      _.uniform4fv(vt.at, zt);
                      break;
                    case _.INT_VEC2:
                      _.uniform2iv(vt.at, zt);
                      break;
                    case _.FLOAT_MAT4:
                      _.uniformMatrix4fv(vt.at, !1, zt);
                      break;
                    default:
                      throw new Error(lt + ": no way to set " + Ct);
                  }
                }
              }
              return Gt;
            },
            free() {
              K.delete(Gt), _.deleteProgram(wt);
            },
          };
        return K.add(Gt), Gt;
      }),
        (b.parallel = !!C),
        (b.compiled = () => {
          if (!_.isContextLost()) {
            if (C) {
              for (const lt of K) if (!lt.ready()) return !1;
            } else if (
              K.size &&
              ((!tt &&
                ((tt = _.fenceSync(_.SYNC_GPU_COMMANDS_COMPLETE, 0)),
                _.flush(),
                (ht = performance.now()),
                tt)) ||
                (tt && _.getSyncParameter(tt, _.SYNC_STATUS) !== _.SIGNALED && performance.now() - ht < 6e4))
            )
              return !1;
          }
          tt = null;
          for (const lt of [...K]) lt.u;
          return !0;
        }),
        (b.ready = async () => {
          for (; !b.compiled(); ) await new Promise((lt) => setTimeout(lt, 8));
        });
    }
    function v(b, P) {
      const { gl: o, canvas: y, hdr: L } = b,
        _ = o.getExtension("EXT_texture_filter_anisotropic"),
        C = L ? [o.RGBA16F, o.RGBA, o.HALF_FLOAT] : [o.RGBA8, o.RGBA, o.UNSIGNED_BYTE],
        K = {
          rgba8: [o.RGBA8, o.RGBA, o.UNSIGNED_BYTE],
          rg8: [o.RG8, o.RG, o.UNSIGNED_BYTE],
          r8: [o.R8, o.RED, o.UNSIGNED_BYTE],
          hdr: C,
          r11f: P ? [o.R11F_G11F_B10F, o.RGB, o.UNSIGNED_INT_10F_11F_11F_REV] : C,
          rg16f: [o.RG16F, o.RG, o.HALF_FLOAT],
          r16f: [o.R16F, o.RED, o.FLOAT],
          rgba32ui: [o.RGBA32UI, o.RGBA_INTEGER, o.UNSIGNED_INT],
          depth: [o.DEPTH_COMPONENT24, o.DEPTH_COMPONENT, o.UNSIGNED_INT],
        };
      K.shadow = K.depth;
      const z = (tt, ht) => Math.floor(Math.log2(Math.max(tt, ht))) + 1;
      (b.texture = (
        tt,
        ht,
        lt = "rgba8",
        {
          data: Dt = null,
          filter: At = lt === "depth" ? o.NEAREST : o.LINEAR,
          wrap: B = o.CLAMP_TO_EDGE,
          mips: kt = !1,
          layers: $t = 0,
          aniso: xt = 0,
        } = {},
      ) => {
        const Bt = o.createTexture(),
          [wt, Nt, qt] = K[lt],
          Ut = $t ? o.TEXTURE_2D_ARRAY : o.TEXTURE_2D,
          Vt = kt === !0 ? z(tt, ht) : kt || 1;
        o.bindTexture(Ut, Bt),
          $t ? o.texStorage3D(Ut, Vt, wt, tt, ht, $t) : o.texStorage2D(Ut, Vt, wt, tt, ht),
          Dt && (o.pixelStorei(o.UNPACK_ALIGNMENT, 1), o.texSubImage2D(Ut, 0, 0, 0, tt, ht, Nt, qt, Dt));
        for (const [Gt, jt] of [
          [o.TEXTURE_MIN_FILTER, kt ? o.LINEAR_MIPMAP_LINEAR : At],
          [o.TEXTURE_MAG_FILTER, At],
          [o.TEXTURE_WRAP_S, B],
          [o.TEXTURE_WRAP_T, B],
        ])
          o.texParameteri(Ut, Gt, jt);
        return (
          lt === "shadow" &&
            (o.texParameteri(Ut, o.TEXTURE_COMPARE_MODE, o.COMPARE_REF_TO_TEXTURE),
            o.texParameteri(Ut, o.TEXTURE_COMPARE_FUNC, o.LEQUAL)),
          xt && _ && o.texParameterf(Ut, _.TEXTURE_MAX_ANISOTROPY_EXT, xt),
          Bt
        );
      }),
        (b.picture = (
          tt,
          {
            into: ht = null,
            flip: lt = !0,
            premultiply: Dt = !1,
            mips: At = !!tt,
            wrap: B = o.CLAMP_TO_EDGE,
            aniso: kt = 0,
          } = {},
        ) => {
          const $t = o.TEXTURE_2D,
            xt = ht || o.createTexture(),
            Bt = (wt, Nt) => {
              o.pixelStorei(o.UNPACK_FLIP_Y_WEBGL, wt), o.pixelStorei(o.UNPACK_PREMULTIPLY_ALPHA_WEBGL, Nt);
            };
          o.bindTexture($t, xt),
            tt
              ? (Bt(lt, Dt), o.texImage2D($t, 0, o.RGBA8, o.RGBA, o.UNSIGNED_BYTE, tt), Bt(!1, !1))
              : o.texImage2D($t, 0, o.RGBA8, 1, 1, 0, o.RGBA, o.UNSIGNED_BYTE, null),
            At && o.generateMipmap($t);
          for (const [wt, Nt] of [
            [o.TEXTURE_MIN_FILTER, At ? o.LINEAR_MIPMAP_LINEAR : o.LINEAR],
            [o.TEXTURE_MAG_FILTER, o.LINEAR],
            [o.TEXTURE_WRAP_S, B],
            [o.TEXTURE_WRAP_T, B],
          ])
            o.texParameteri($t, wt, Nt);
          return kt && _ && o.texParameterf($t, _.TEXTURE_MAX_ANISOTROPY_EXT, kt), xt;
        }),
        (b.update = (tt, ht, lt, Dt, At) => {
          const [, B, kt] = K[Dt];
          o.bindTexture(o.TEXTURE_2D, tt),
            o.pixelStorei(o.UNPACK_ALIGNMENT, 1),
            o.texSubImage2D(o.TEXTURE_2D, 0, 0, 0, ht, lt, B, kt, At);
        }),
        (b.bind = (tt, ht, lt = o.TEXTURE_2D) => {
          o.activeTexture(o.TEXTURE0 + tt), o.bindTexture(lt, ht);
        }),
        (b.mips = (tt, ht = o.TEXTURE_2D) => {
          o.bindTexture(ht, tt), o.generateMipmap(ht);
        }),
        (b.samples = (tt) => (o.getInternalformatParameter(o.RENDERBUFFER, K[tt][0], o.SAMPLES) || [])[0] || 1),
        (b.target = (
          tt,
          ht,
          lt,
          { depth: Dt = !1, samples: At = 0, from: B = null, filter: kt, wrap: $t, optional: xt = !1 } = {},
        ) => {
          const Bt = o.createFramebuffer(),
            wt = o.FRAMEBUFFER,
            Nt = { w: tt, h: ht, f: Bt },
            qt = [],
            Ut = lt === "shadow" || lt === "depth";
          o.bindFramebuffer(wt, Bt);
          const Vt = (jt, Ct) => {
            const vt = o.RENDERBUFFER,
              zt = o.createRenderbuffer();
            o.bindRenderbuffer(vt, zt),
              At > 1
                ? o.renderbufferStorageMultisample(vt, At, jt, tt, ht)
                : o.renderbufferStorage(vt, jt, tt, ht),
              o.framebufferRenderbuffer(wt, Ct, vt, zt),
              qt.push(() => o.deleteRenderbuffer(zt));
          };
          if ((At > 1 && (At = Math.min(At, b.samples(lt))), At))
            Vt(K[lt][0], o.COLOR_ATTACHMENT0), Vt(o.DEPTH_COMPONENT24, o.DEPTH_ATTACHMENT);
          else {
            const jt = (Ct) => {
              const vt = b.texture(tt, ht, Ct, { ...(kt && { filter: kt }), ...($t && { wrap: $t }) });
              return qt.push(() => o.deleteTexture(vt)), vt;
            };
            (Nt.texs = B ? [B.tex || B] : Ut ? [] : [].concat(lt).map(jt)),
              (Nt.tex = Nt.texs[0]),
              Nt.texs.forEach((Ct, vt) =>
                o.framebufferTexture2D(wt, o.COLOR_ATTACHMENT0 + vt, o.TEXTURE_2D, Ct, 0),
              ),
              Nt.texs.length > 1 && o.drawBuffers(Nt.texs.map((Ct, vt) => o.COLOR_ATTACHMENT0 + vt)),
              Nt.texs.length || (o.drawBuffers([o.NONE]), o.readBuffer(o.NONE)),
              Dt === "buffer"
                ? Vt(o.DEPTH_COMPONENT24, o.DEPTH_ATTACHMENT)
                : (Dt || Ut) &&
                  ((Nt.depth = b.texture(tt, ht, Ut ? lt : "depth")),
                  o.framebufferTexture2D(wt, o.DEPTH_ATTACHMENT, o.TEXTURE_2D, Nt.depth, 0),
                  qt.push(() => o.deleteTexture(Nt.depth)));
          }
          (Nt.bind = () => {
            o.bindFramebuffer(wt, Bt), o.viewport(0, 0, tt, ht);
          }),
            (Nt.free = () => {
              o.deleteFramebuffer(Bt);
              for (const jt of qt) jt();
            });
          const Gt = o.checkFramebufferStatus(wt);
          if (Gt === o.FRAMEBUFFER_COMPLETE || o.isContextLost()) return Nt;
          if ((Nt.free(), xt)) return null;
          throw new Error(`render target ${lt} ${tt}x${ht} incomplete 0x${Gt.toString(16)}`);
        }),
        (b.screen = {
          f: null,
          get w() {
            return y.width;
          },
          get h() {
            return y.height;
          },
          bind() {
            o.bindFramebuffer(o.FRAMEBUFFER, null), o.viewport(0, 0, y.width, y.height);
          },
        }),
        (b.copy = (tt, ht, { colour: lt = !0, depth: Dt = !1, smooth: At = !1 } = {}) => {
          o.bindFramebuffer(o.READ_FRAMEBUFFER, tt.f),
            o.bindFramebuffer(o.DRAW_FRAMEBUFFER, ht.f),
            o.blitFramebuffer(
              0,
              0,
              tt.w,
              tt.h,
              0,
              0,
              ht.w,
              ht.h,
              (lt ? o.COLOR_BUFFER_BIT : 0) | (Dt ? o.DEPTH_BUFFER_BIT : 0),
              At ? o.LINEAR : o.NEAREST,
            );
        }),
        (b.resolve = (tt, ht, lt = !0) => b.copy(tt, ht, { depth: lt }));
    }
    var N = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2DShadow;
`,
      I = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5124: 4, 5125: 4, 5126: 4 },
      st = new WeakMap();
    function mt(b) {
      if (st.has(b)) return st.get(b)();
      const {
          bindTexture: P,
          activeTexture: o,
          useProgram: y,
          bindVertexArray: L,
          deleteTexture: _,
          deleteProgram: C,
          deleteVertexArray: K,
        } = b,
        z = new Map();
      let tt, ht, lt, Dt;
      const At = () => {
        (tt = b.TEXTURE0), (ht = new Map()), (lt = Dt = null), z.clear(), z.set(tt, ht);
      };
      At(),
        st.set(b, At),
        Object.assign(b, {
          activeTexture(B) {
            B !== tt && ((tt = B), (ht = z.get(B)), ht || z.set(B, (ht = new Map())), o.call(b, B));
          },
          bindTexture(B, kt) {
            ht.get(B) !== kt && (ht.set(B, kt), P.call(b, B, kt));
          },
          useProgram(B) {
            B !== lt && y.call(b, (lt = B));
          },
          bindVertexArray(B) {
            B !== Dt && L.call(b, (Dt = B));
          },
          deleteTexture(B) {
            for (const kt of z.values()) for (const [$t, xt] of kt) xt === B && kt.delete($t);
            _.call(b, B);
          },
          deleteProgram(B) {
            B === lt && (lt = null), C.call(b, B);
          },
          deleteVertexArray(B) {
            B === Dt && (Dt = null), K.call(b, B);
          },
        });
    }
    function l(
      b,
      {
        power: P = "high-performance",
        half: o = !1,
        cache: y = !1,
        head: L = N,
        units: _,
        attributes: C,
        blocks: K,
      } = {},
    ) {
      const z = b.getContext("webgl2", {
        antialias: !1,
        alpha: !1,
        depth: !1,
        stencil: !1,
        powerPreference: P,
      });
      if (!z) return null;
      y && mt(z);
      const tt = !!z.getExtension("EXT_color_buffer_float"),
        ht = tt || (o && !!z.getExtension("EXT_color_buffer_half_float")),
        lt = { gl: z, canvas: b, hdr: ht, draws: 0, tris: 0 };
      z.getExtension("OES_texture_float_linear"),
        D(lt, { head: L, units: _, attributes: C, blocks: K }),
        v(lt, tt);
      const Dt = (xt, Bt) => {
        const wt = xt.reduce((qt, [, Ut, Vt = z.FLOAT]) => qt + Ut * I[Vt], 0);
        let Nt = 0;
        for (const [qt, Ut, Vt = z.FLOAT, Gt = !1] of xt)
          z.enableVertexAttribArray(qt),
            Gt === "whole"
              ? z.vertexAttribIPointer(qt, Ut, Vt, wt, Nt)
              : z.vertexAttribPointer(qt, Ut, Vt, Gt, wt, Nt),
            Bt && z.vertexAttribDivisor(qt, Bt),
            (Nt += Ut * I[Vt]);
        return wt;
      };
      (lt.mesh = (xt, { vertex: Bt, instance: wt = null, index: Nt = null, max: qt = 1 }) => {
        const Ut = z.createVertexArray(),
          Vt = z.createBuffer(),
          Gt = Nt && z.createBuffer();
        z.bindVertexArray(Ut),
          z.bindBuffer(z.ARRAY_BUFFER, Vt),
          z.bufferData(z.ARRAY_BUFFER, xt, z.STATIC_DRAW);
        const jt = Dt(Bt, 0);
        Gt &&
          (z.bindBuffer(z.ELEMENT_ARRAY_BUFFER, Gt), z.bufferData(z.ELEMENT_ARRAY_BUFFER, Nt, z.STATIC_DRAW));
        const Ct = Nt ? Nt.length : xt.byteLength / jt,
          vt = Nt && (Nt.BYTES_PER_ELEMENT === 4 ? z.UNSIGNED_INT : z.UNSIGNED_SHORT),
          zt = { n: Ct, type: vt, count: wt ? 0 : 1, max: qt, vao: Ut };
        let oe = null;
        if (wt) {
          const le = wt.reduce((i, f) => i + f[1], 0),
            ce = new Float32Array(qt * le);
          (oe = z.createBuffer()),
            z.bindBuffer(z.ARRAY_BUFFER, oe),
            z.bufferData(z.ARRAY_BUFFER, ce.byteLength, z.DYNAMIC_DRAW),
            Dt(wt, 1),
            (zt.data = ce),
            (zt.clear = () => {
              zt.count = 0;
            }),
            (zt.push = (...i) => {
              zt.count < qt && (ce.set(i, zt.count * le), zt.count++);
            }),
            (zt.upload = () => {
              zt.count &&
                (z.bindBuffer(z.ARRAY_BUFFER, oe), z.bufferSubData(z.ARRAY_BUFFER, 0, ce, 0, zt.count * le));
            }),
            (zt.fill = (i) => {
              (zt.count = i.length / le),
                zt.count && (z.bindBuffer(z.ARRAY_BUFFER, oe), z.bufferData(z.ARRAY_BUFFER, i, z.DYNAMIC_DRAW));
            });
        }
        return (
          z.bindVertexArray(null),
          (zt.draw = () => {
            zt.count &&
              (z.bindVertexArray(Ut),
              Nt
                ? wt
                  ? z.drawElementsInstanced(z.TRIANGLES, Ct, vt, 0, zt.count)
                  : z.drawElements(z.TRIANGLES, Ct, vt, 0)
                : wt
                  ? z.drawArraysInstanced(z.TRIANGLES, 0, Ct, zt.count)
                  : z.drawArrays(z.TRIANGLES, 0, Ct),
              lt.draws++,
              (lt.tris += (Ct / 3) * zt.count));
          }),
          (zt.free = () => {
            z.deleteVertexArray(Ut),
              z.deleteBuffer(Vt),
              Gt && z.deleteBuffer(Gt),
              oe && z.deleteBuffer(oe),
              (zt.count = 0);
          }),
          zt
        );
      }),
        (lt.quads = (xt, Bt = 3, { corners: wt = -1 } = {}) => {
          const Nt = typeof Bt == "number" ? Array.from({ length: Bt }, (Ct, vt) => [vt, 4]) : Bt,
            qt = Nt.reduce((Ct, vt) => Ct + vt[1], 0),
            Ut = z.createVertexArray(),
            Vt = z.createBuffer(),
            Gt = new Float32Array(xt * qt),
            jt = wt < 0 ? null : z.createBuffer();
          return (
            z.bindVertexArray(Ut),
            jt &&
              (z.bindBuffer(z.ARRAY_BUFFER, jt),
              z.bufferData(z.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), z.STATIC_DRAW),
              Dt([[wt, 2]], 0)),
            z.bindBuffer(z.ARRAY_BUFFER, Vt),
            z.bufferData(z.ARRAY_BUFFER, Gt.byteLength, z.DYNAMIC_DRAW),
            Dt(Nt, 1),
            z.bindVertexArray(null),
            {
              data: Gt,
              max: xt,
              size: qt,
              draw(Ct, vt = Gt) {
                Ct &&
                  (vt && (z.bindBuffer(z.ARRAY_BUFFER, Vt), z.bufferSubData(z.ARRAY_BUFFER, 0, vt, 0, Ct * qt)),
                  z.bindVertexArray(Ut),
                  z.drawArraysInstanced(z.TRIANGLE_STRIP, 0, 4, Ct),
                  lt.draws++);
              },
              free() {
                z.deleteVertexArray(Ut), z.deleteBuffer(Vt), jt && z.deleteBuffer(jt);
              },
            }
          );
        }),
        (lt.uniforms = (xt, Bt = 0) => {
          const wt = z.createBuffer(),
            Nt = new Float32Array(xt);
          return (
            z.bindBuffer(z.UNIFORM_BUFFER, wt),
            z.bufferData(z.UNIFORM_BUFFER, Nt.byteLength, z.DYNAMIC_DRAW),
            z.bindBufferBase(z.UNIFORM_BUFFER, Bt, wt),
            {
              data: Nt,
              send() {
                z.bindBuffer(z.UNIFORM_BUFFER, wt), z.bufferSubData(z.UNIFORM_BUFFER, 0, Nt);
              },
              free() {
                z.deleteBuffer(wt);
              },
            }
          );
        });
      const At = z.createVertexArray();
      (lt.empty = At),
        (lt.full = () => {
          z.bindVertexArray(At), z.drawArrays(z.TRIANGLES, 0, 3), lt.draws++;
        }),
        (lt.pass = (xt, Bt, wt) => {
          xt.bind(), Bt.use().set(wt), lt.full();
        });
      const B = z.getExtension("EXT_disjoint_timer_query_webgl2"),
        kt = {};
      let $t = null;
      return (
        (lt.timer = {
          there: !!B,
          ms: {},
          begin(xt) {
            if (!B || $t || kt[xt]) return;
            const Bt = z.createQuery();
            z.beginQuery(B.TIME_ELAPSED_EXT, Bt), ($t = xt), (kt[xt] = { q: Bt, open: !0 });
          },
          end(xt) {
            $t === xt && (z.endQuery(B.TIME_ELAPSED_EXT), ($t = null), (kt[xt].open = !1));
          },
          poll(xt) {
            for (const Bt in kt) {
              const wt = kt[Bt];
              !wt ||
                wt.open ||
                !z.getQueryParameter(wt.q, z.QUERY_RESULT_AVAILABLE) ||
                (z.getParameter(B.GPU_DISJOINT_EXT) ||
                  ((lt.timer.ms[Bt] = z.getQueryParameter(wt.q, z.QUERY_RESULT) / 1e6),
                  xt && xt(Bt, lt.timer.ms[Bt])),
                z.deleteQuery(wt.q),
                (kt[Bt] = null));
            }
          },
        }),
        lt
      );
    }
    var c = {};
    _t(c, {
      aces: () => M,
      blur4FS: () => H,
      fullVS: () => x,
      growFS: () => k,
      linearDepth: () => g,
      noise: () => $,
      occlusionFS: () => T,
      shrinkFS: () => h,
    });
    var s = (b) => {
        const P = String(b);
        return typeof b != "number" ? P : /[.e]/.test(P) ? P.replace(/^(-?)0\./, "$1.") : P + ".";
      },
      x =
        "out vec2 uv; void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);uv=p;gl_Position=vec4(p*2.-1.,0.,1.);}",
      M = "vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}",
      $ = `
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return vn(p)*.55+vn(p*2.1+7.)*.3+vn(p*4.3+3.)*.15;}`,
      g = (b, P, o, y) =>
        `float ${b}(vec2 u){float z=texture(${P},u).r*2.-1.;return 2.*${o}*${y}/(${y}+${o}-z*(${y}-${o}));}`,
      h = ({
        limit: b = 40,
        prefilter: P = "",
      } = {}) => `in vec2 uv; out vec4 o; uniform sampler2D uT; uniform vec2 uPx; uniform float uFirst;
vec3 s(vec2 d){vec3 c=min(texture(uT,uv+d*uPx).rgb,vec3(${s(b)})); if(uFirst>.5){${P}} return c;}
void main(){ o=vec4((s(vec2(-1.))+s(vec2(1.,-1.))+s(vec2(-1.,1.))+s(vec2(1.)))*.2+s(vec2(0.))*.2,1.); }`,
      k = `in vec2 uv; out vec4 o; uniform sampler2D uT; uniform vec2 uPx; uniform float uK;
void main(){ vec3 c=texture(uT,uv).rgb*4.; for(int i=0;i<4;i++){vec2 d=vec2(i<2?-1:1,(i&1)*2-1); c+=texture(uT,uv+d*uPx).rgb; vec2 e=i<2?vec2(d.y,0.):vec2(0.,d.y); c+=texture(uT,uv+e*uPx).rgb*2.;} o=vec4(c/16.*uK,1.); }`,
      H =
        "in vec2 uv; out vec4 o; uniform sampler2D uT; uniform vec2 uPx; void main(){float s=0.;for(int x=0;x<4;x++)for(int y=0;y<4;y++)s+=texture(uT,uv+(vec2(x,y)-1.5)*uPx).r;o=vec4(s/16.);}",
      T = ({
        taps: b = 12,
        radius: P = 1.5,
        term: o = "max(dot(d,n)-.04,0.)/(l+.12)*max(1.-l/(R*R*2.),0.)",
        strength: y = 0.2,
      } = {}) => `
in vec2 uv; out vec4 o; uniform sampler2D uDepth; uniform mat4 uInvP; uniform vec2 uPx; uniform float uProj;
// This pass is half size, so uv falls exactly on the edge between two depth pixels. Step to a pixel's centre, or rounding flips from row to row and draws bands on ground seen from low down.
vec3 vp(vec2 u){u=(floor(u/uPx-.5)+.5)*uPx;vec4 p=uInvP*vec4(u*2.-1.,texture(uDepth,u).r*2.-1.,1.);return p.xyz/p.w;}
void main(){ vec3 p=vp(uv); vec3 dx=vp(uv+vec2(uPx.x,0.))-p,dx2=p-vp(uv-vec2(uPx.x,0.)),dy=vp(uv+vec2(0.,uPx.y))-p,dy2=p-vp(uv-vec2(0.,uPx.y));
  if(abs(dx2.z)<abs(dx.z))dx=dx2; if(abs(dy2.z)<abs(dy.z))dy=dy2; vec3 n=normalize(cross(dx,dy));
  float a=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.283,occ=0.; float R=${s(P)},rs=R*uProj/-p.z;
  for(int i=0;i<${b};i++){ float f=(float(i)+.5)/${s(b)}; float t=a+float(i)*2.4; vec2 u=uv+vec2(cos(t)*uPx.x/uPx.y,sin(t))*rs*f*.5; vec3 d=vp(u)-p; float l=dot(d,d); occ+=${o}; }
  o=vec4(clamp(1.-occ*${s(y)},0.,1.)); }`,
      X = (b) => [1 / b.w, 1 / b.h];
    function Q(b, { shrink: P, grow: o, from: y, levels: L, k: _ = 1 }) {
      const { gl: C } = b;
      let K = y;
      L.forEach((z, tt) => {
        b.pass(z, P, { uT: K.tex, uPx: X(K), uFirst: tt ? 0 : 1 }), (K = z);
      }),
        C.enable(C.BLEND),
        C.blendFunc(C.ONE, C.ONE);
      for (let z = L.length - 1; z > 0; z--) b.pass(L[z - 1], o, { uT: L[z].tex, uPx: X(L[z]), uK: _ });
      C.disable(C.BLEND);
    }
    var ot = (b, P, o, y = 5) =>
      Array.from({ length: y }, (L, _) => b.target(Math.max(2, P >> _), Math.max(2, o >> _), "hdr"));
    function Pt(b, { program: P, blur: o, scene: y, view: L, rough: _, into: C }) {
      b.pass(_, P, { uDepth: y.depth, uInvP: L.invP, uPx: X(y), uProj: L.proj[5] }),
        b.pass(C, o, { uT: _.tex, uPx: X(_) });
    }
    function ft(b, { dpr: P = 2, scale: o = 1, limit: y = 1 / 0, min: L = [320, 200] } = {}) {
      const _ = Math.min(globalThis.devicePixelRatio || 1, P) * o,
        C = Math.max(L[0], Math.round(b.clientWidth * _)),
        K = Math.max(L[1], Math.round(b.clientHeight * _)),
        z = Math.min(1, Math.sqrt(y / (C * K)));
      return [Math.round(C * z), Math.round(K * z)];
    }
    function Mt({ eye: b, at: P, up: o = [0, 1, 0], fov: y, aspect: L, near: _, far: C }) {
      const K = r.look(b, P, o),
        z = r.persp(y, L, _, C),
        tt = r.mul(z, K);
      return {
        eye: b,
        fov: y,
        near: _,
        far: C,
        view: K,
        proj: z,
        vp: tt,
        inv: r.inv(tt),
        invP: r.inv(z),
        right: [K[0], K[4], K[8]],
        up: [K[1], K[5], K[9]],
      };
    }
    function U(b, P, o) {
      const y = (_) => {
          const C = r.apply(b, [P, o, _]);
          return [C[0] / C[3], C[1] / C[3], C[2] / C[3]];
        },
        L = y(-1);
      return { o: L, d: m.norm(m.sub(y(1), L)) };
    }
    function q(b, P, o, y = 0) {
      const L = (z) => {
          const tt = r.apply(b, [P * 2 - 1, 1 - o * 2, z]);
          return [tt[0] / tt[3], tt[1] / tt[3], tt[2] / tt[3]];
        },
        _ = L(-1),
        C = L(1),
        K = (y - _[1]) / (C[1] - _[1]);
      return [_[0] + (C[0] - _[0]) * K, _[2] + (C[2] - _[2]) * K];
    }
    function dt(b, P, o, y) {
      const L = r.apply(b, P);
      return [((L[0] / L[3]) * 0.5 + 0.5) * o, (0.5 - (L[1] / L[3]) * 0.5) * y];
    }
    var bt = (b, { back: P, half: [o, y], near: L, far: _ }) =>
      r.mul(r.ortho(-o, o, -y, y, L, _), r.look([b[0] * P, b[1] * P, b[2] * P], [0, 0, 0], [0, 1, 0]));
    function Tt(b, P = new Float32Array(24)) {
      for (let o = 0; o < 6; o++) {
        const y = o >> 1,
          L = o & 1 ? -1 : 1,
          _ = b[3] + L * b[y],
          C = b[7] + L * b[4 + y],
          K = b[11] + L * b[8 + y],
          z = b[15] + L * b[12 + y],
          tt = Math.hypot(_, C, K);
        (P[o * 4] = _ / tt), (P[o * 4 + 1] = C / tt), (P[o * 4 + 2] = K / tt), (P[o * 4 + 3] = z / tt);
      }
      return P;
    }
    var Ft = (b, P, o, y, L, _ = 6) => {
      for (let C = 0; C < _ * 4; C += 4) if (b[C] * P + b[C + 1] * o + b[C + 2] * y + b[C + 3] < -L) return !1;
      return !0;
    };
    function Lt(b, P = 0.2) {
      let o = 0;
      return {
        advance(y, L) {
          for (o = Math.min(o + y, P); o >= b; ) if (((o -= b), L(b) === !1)) return !1;
          return !0;
        },
        reset() {
          o = 0;
        },
        get alpha() {
          return o / b;
        },
      };
    }
    function It(b, { longest: P = 0.1, idle: o = () => !1, stopped: y = () => !1 } = {}) {
      let L = 0,
        _ = 0,
        C = 16.67,
        K = 0;
      const z = [],
        tt = (ht) => {
          if ((requestAnimationFrame(tt), y())) return;
          const lt = ht - _;
          (_ = ht),
            z.push(lt),
            z.length === 90 && ((C = pt(z.sort((kt, $t) => kt - $t)[45], 4, 34)), (z.length = 0));
          const Dt = Math.max(1, Math.floor(16.67 / C + 0.25));
          if (++K < Dt) return;
          K = 0;
          const At = ht - L,
            B = C * Dt;
          (L = ht), !o() && b(Math.min(At / 1e3, P), At, B);
        };
      requestAnimationFrame((ht) => {
        (L = ht), tt(ht + 16);
      });
    }
    function Rt(b, { patience: P = 90, calm: o = 240 } = {}) {
      let y = 0;
      return {
        frame(L, _) {
          L < 250 && (y = Math.max(-o, y + (L > Math.max(24, _ * 1.5) ? 1 : -0.6))),
            y > P && b() !== !1 && (y = -o);
        },
        rest() {
          y = -o;
        },
      };
    }
    // One finger or button moves, two fingers pinch, twist and move together.
    function Xt(b, P) {
      const o = new Map(), SLACK = 0.14;
      let y = !1, held = 0, flick = null, tap = null;
      const middle = () => {
        const [C, K = C] = o.values();
        return { x: (C.x + K.x) / 2, y: (C.y + K.y) / 2, d: Math.max(20, Math.hypot(K.x - C.x, K.y - C.y)), a: Math.atan2(K.y - C.y, K.x - C.x) };
      };
      const allowed = (C) => !P.allow || P.allow(C);
      const _ = (C) => {
        if (!o.delete(C.pointerId)) return;
        flick = o.size ? null : flick;
        if (o.size) return;
        b.classList.remove("drag"), P.hold && P.hold(!1);
        // A short touch that stays in place is a tap, not a move.
        if (tap && C.type === "pointerup" && C.timeStamp - tap.t < 1000) P.tap && P.tap(middleOf(C));
        tap = null;
        // A finger that leaves the glass while moving gives the map a short push.
        if (flick && C.type === "pointerup" && C.pointerType === "touch" && C.timeStamp - flick.t < 60) P.flick && P.flick(flick.x, flick.y, middleOf(C));
        flick = null;
      };
      const middleOf = (C) => ({ x: C.clientX, y: C.clientY });
      const drop = () => { for (const id of [...o.keys()]) _({ pointerId: id, type: "lost" }); };
      b.addEventListener("contextmenu", (C) => C.preventDefault()),
        b.addEventListener("pointerdown", (C) => {
          // The first finger of a touch means that no other finger is down. Forget any whose end never arrived.
          if (C.isPrimary) drop();
          if (!allowed(C) || o.size > 1) return;
          o.set(C.pointerId, { x: C.clientX, y: C.clientY });
          try { b.setPointerCapture(C.pointerId); } catch {}
          (y = C.button === 2 || C.button === 1), (held = 0), (flick = null);
          tap = o.size === 1 && !y ? { x: C.clientX, y: C.clientY, t: C.timeStamp } : null;
          b.classList.add("drag"), P.hold && P.hold(!0);
        }),
        b.addEventListener("pointermove", (C) => {
          const K = o.get(C.pointerId);
          if (!K) return;
          // A menu can open while the canvas still has pointer capture.
          if (!allowed(C)) {
            if (b.hasPointerCapture(C.pointerId)) b.releasePointerCapture(C.pointerId);
            _(C);
            return;
          }
          if (tap && Math.hypot(C.clientX - tap.x, C.clientY - tap.y) > 10) tap = null;
          P.first && P.first(C);
          const from = middle(), two = o.size > 1, x = C.clientX - K.x, z = C.clientY - K.y;
          (K.x = C.clientX), (K.y = C.clientY);
          const to = middle();
          if (two) {
            // Fingers never pinch in a straight line. Turn only after a clear twist, without a jump.
            let twist = Math.atan2(Math.sin(to.a - from.a), Math.cos(to.a - from.a));
            const before = Math.abs(held) - SLACK;
            held += twist;
            const over = Math.abs(held) - SLACK;
            if (over <= 0) twist = 0;
            else if (before < 0) { twist = Math.sign(held) * over; held = Math.sign(held) * 9; }
            P.pinch({ zoom: from.d / to.d, twist, from, to });
          } else if (y && P.turn) P.turn(x, z);
          else {
            const gap = flick ? Math.max(1, C.timeStamp - flick.t) : 16, k = flick ? 0.6 : 1;
            flick = { t: C.timeStamp, x: (flick?.x || 0) * (1 - k) + (x / gap) * k, y: (flick?.y || 0) * (1 - k) + (z / gap) * k };
            P.move(from, to);
          }
        });
      for (const C of ["pointerup", "pointercancel", "lostpointercapture"]) b.addEventListener(C, _);
      // Some browsers end a touch on another element, or only when the page comes back.
      if (b.ownerDocument) {
        const page = b.ownerDocument;
        for (const C of ["pointerup", "pointercancel"]) page.addEventListener(C, _, !0);
        page.addEventListener("visibilitychange", drop);
        // Safari zooms the whole page on a pinch, even one that starts on a button, and then keeps it zoomed.
        // On a Mac trackpad the same events are the only sign of a pinch.
        let pad = null;
        page.addEventListener("gesturestart", (C) => { C.preventDefault(), (pad = !o.size && C.target === b && allowed(C) ? { s: 1, r: 0 } : null); }, { passive: !1 });
        page.addEventListener("gesturechange", (C) => {
          C.preventDefault();
          if (!pad || o.size || !allowed(C) || !(C.scale > 0)) return;
          const at = middleOf(C);
          P.first && P.first(C);
          P.pinch({ zoom: pad.s / C.scale, twist: ((C.rotation - pad.r) * Math.PI) / 180 || 0, from: at, to: at });
          pad = { s: C.scale, r: C.rotation || 0 };
        }, { passive: !1 });
        page.addEventListener("gestureend", (C) => { C.preventDefault(), (pad = null); }, { passive: !1 });
      }
      P.wheel &&
        b.addEventListener(
          "wheel",
          (C) => {
            C.preventDefault(), P.wheel(C);
          },
          { passive: !1 },
        );
    }
    // Without working storage, progress lasts until the page closes.
    var kept = new Map();
    var Yt = (b) => ({
      get(P, o) {
        try {
          return JSON.parse(kept.get(b + P) ?? localStorage.getItem(b + P)) ?? o;
        } catch {
          return o;
        }
      },
      set(P, o) {
        const X = JSON.stringify(o);
        try {
          return localStorage.setItem(b + P, X), kept.delete(b + P), !0;
        } catch {
          return X === void 0 || kept.set(b + P, X), !1;
        }
      },
      remove(P) {
        kept.delete(b + P);
        try {
          localStorage.removeItem(b + P);
        } catch {}
      },
    });
    function re({ ms: b = 4, rest: P = 8 } = {}) {
      const o = [];
      let y = null,
        L = !1;
      const _ = () => {
        L = !0;
        const C = performance.now();
        do
          try {
            if (y) y.next().done && (y = null);
            else {
              if (!o.length) {
                L = !1;
                return;
              }
              (y = o.shift()()), (!y || typeof y.next != "function") && (y = null);
            }
          } catch {
            y = null;
          }
        while (performance.now() - C < b);
        setTimeout(_, P);
      };
      return {
        queue: o,
        add(...C) {
          o.push(...C);
        },
        get running() {
          return L;
        },
        start() {
          L || _();
        },
      };
    }
    var Zt = (b, P, o) => {
        const y = b.createGain();
        return (y.gain.value = P), o && y.connect(o), y;
      },
      te = (b, P, o, y, L) => {
        const _ = b.createBiquadFilter();
        return (_.type = P), (_.frequency.value = o), (_.Q.value = y), L && _.connect(L), _;
      },
      he = (b, P, o) => {
        if (!b.createStereoPanner) return o;
        const y = b.createStereoPanner();
        return (y.pan.value = P), y.connect(o), y;
      },
      ee = (b, P, o) => {
        const y = b.createBuffer(P.length, P[0].length, o);
        return P.forEach((L, _) => y.copyToChannel(L, _)), y;
      },
      ie = (b, P) => {
        const o = b.createBuffer(1, b.sampleRate * P, b.sampleRate),
          y = o.getChannelData(0);
        for (let L = 0; L < y.length; L++) y[L] = Math.random() * 2 - 1;
        return o;
      };
    function ne(
      b,
      {
        muted: P = !1,
        level: o = 1,
        trim: y = 0.72,
        knee: L = 0.7,
        top: _ = 0.97,
        points: C = 1025,
        comp: K = {},
      } = {},
    ) {
      const z = Zt(b, P ? 0 : o, b.destination),
        tt = b.createWaveShaper(),
        ht = new Float32Array(C),
        lt = +(_ - L).toFixed(10);
      for (let B = 0; B < C; B++) {
        const kt = B / ((C - 1) / 2) - 1,
          $t = Math.abs(kt);
        ht[B] = Math.sign(kt) * ($t < L ? $t : L + lt * Math.tanh(($t - L) / lt));
      }
      (tt.curve = ht), tt.connect(z);
      const Dt = Zt(b, y, tt),
        At = b.createDynamicsCompressor();
      for (const [B, kt] of Object.entries({
        threshold: -16,
        knee: 10,
        ratio: 5,
        attack: 0.003,
        release: 0.2,
        ...K,
      }))
        At[B].value = kt;
      return At.connect(Dt), { in: At, mute: z };
    }
    function de(b, P, o, y, L) {
      const _ = Math.round(b.sampleRate * P),
        C = b.createBuffer(2, _, b.sampleRate);
      for (let z = 0; z < 2; z++) o(C.getChannelData(z), z, b.sampleRate);
      const K = b.createConvolver();
      return (K.buffer = C), K.connect(Zt(b, L, y)), K;
    }
    function Kt(b) {
      const P = !!b.createStereoPanner,
        o = (y) => {
          if (!y.src) return;
          const L = y.list.indexOf(y);
          L >= 0 && y.list.splice(L, 1), (y.src.onended = null);
          try {
            y.src.disconnect(), y.g.disconnect(), y.p && y.p.disconnect();
          } catch {}
          y.src = y.g = y.p = null;
        };
      return {
        release: o,
        start(
          y,
          L,
          _,
          C,
          { gain: K = 1, rate: z = 1, pan: tt = 0, hold: ht = 0, name: lt = "", prio: Dt = 0 } = {},
        ) {
          const At = b.createBufferSource(),
            B = b.createGain();
          (At.buffer = L), (At.playbackRate.value = z), (B.gain.value = K), At.connect(B);
          let kt = null;
          tt && P
            ? ((kt = b.createStereoPanner()), (kt.pan.value = tt), B.connect(kt), kt.connect(_))
            : B.connect(_);
          let $t = C + L.duration / z;
          ht > 0 &&
            C + ht + 0.09 < $t &&
            (B.gain.setValueAtTime(K, C),
            B.gain.setValueAtTime(K, C + ht),
            B.gain.linearRampToValueAtTime(0, C + ht + 0.08),
            ($t = C + ht + 0.09));
          const xt = { src: At, g: B, p: kt, name: lt, prio: Dt, t: C, end: $t, list: y };
          return (At.onended = () => o(xt)), At.start(C), ht > 0 && At.stop($t), y.push(xt), xt;
        },
        steal(y) {
          const L = y.list.indexOf(y),
            _ = b.currentTime;
          L >= 0 && y.list.splice(L, 1),
            y.g.gain.cancelScheduledValues(_),
            y.g.gain.setTargetAtTime(0, _, 0.008);
          try {
            y.src.stop(_ + 0.05);
          } catch {
            o(y);
          }
        },
        sweep(y) {
          const L = b.currentTime;
          for (let _ = y.length - 1; _ >= 0; _--) y[_].end < L - 0.5 && o(y[_]);
        },
      };
    }
    return G(W);
  })();
  globalThis.Octant = Object.assign(
    {
      source:
        "(" +
        ut +
        `)();
`,
    },
    et,
  );
})(),
  (function (ut) {
    "use strict";
    const { clamp: et, lerp: ct, smooth: V, vec: St, mat: F } = Octant,
      _t = Octant.valueNoise(),
      at = (S, j, u, m) => ct(j, S, Math.exp(-u * m)),
      G = (S) => {
        const j = Octant.rng(S);
        return (j.int = j.below), j;
      },
      W = (S, j, u = 4) => {
        let m = 0,
          p = 0.5,
          r = 0;
        for (let t = 0; t < u; t++)
          (m += p * _t(S, j)), (r += p), (S = S * 2.03 + 17.1), (j = j * 2.03 + 9.7), (p *= 0.5);
        return m / r;
      },
      gt = { ...F, xf: F.apply },
      pt = { ...St, mix: St.lerp };
    class Z {
      constructor(j) {
        (this.show = j), this.clear();
      }
      clear() {
        (this.now = null), (this.q = []);
      }
      say(j, u = "", m = 4.5, p = 1) {
        const r = {
            text: j,
            kind: u,
            hold: m,
            rank: p,
            age: 0,
            wait: 0,
            read: p ? Math.min(m, 0.9 + 0.035 * j.length) : 1.2,
          },
          t = this.now;
        if (t && t.age < t.read && p < 2 && (p || t.rank)) return void (this.q.length < 4 && this.q.push(r));
        t &&
          t.age < 1 &&
          t.rank &&
          t.hold >= 4 &&
          t.text !== j &&
          this.q.unshift(Object.assign(t, { age: 0, wait: 0 })),
          this.put(r);
      }
      put(j) {
        (this.now = j), this.show(j);
      }
      step(j) {
        const u = this.now;
        for (const m of this.q) m.wait += j;
        if (
          ((this.q = this.q.filter((m) => m.wait < (m.rank ? 9 : 2))),
          !!u && ((u.age += j), this.q.length ? u.age >= u.read : u.age >= u.hold))
        ) {
          const m = this.q.findIndex((p) => p.rank);
          this.put(this.q.splice(Math.max(0, m), 1)[0] || null);
        }
      }
    }
    // One simulation unit represents $10M. Format only at the display boundary
    // so the game's quotes, ledger, score thresholds and saves keep their units.
    function money(value, signed, exact) {
      let units = Math.abs(value);
      if (!units) return "$0";
      const sign = value < 0 ? "−" : signed ? "+" : "";
      // Round once in ledger units, then select the suffix so a carry into
      // trillions displays as $1T. Tooltips can retain the exact quote.
      if (!exact && units >= 100) {
        const step = units >= 100000 ? 10000 : 10;
        units = Math.round(units / step) * step;
      }
      const amount = units >= 100000 ? units / 100000 + "T"
        : units >= 100 ? units / 100 + "B" : units * 10 + "M";
      return sign + "$" + amount;
    }
    Object.assign(ut, {
      // A control outage suspends ground motion. A fixed-wing aircraft
      // remains in flight, even though its weapons and sensors are offline.
      airTime(team,kind,lag=0){
        const soaring=kind==='jet'||kind==='airlift'||kind==='ac130'||kind==='carrier';
        const stopped=!soaring&&team.freeze>0&&team.brickTier>=2;
        return Math.max(0,team.flight+(soaring?team.coast||0:0)-(stopped?0:lag));
      },
      wreckSites:[
    // x, z, heading, scale, list, pitch, suspension collapse
    [-22,-15.35,2.24,.59,-.118,-.043,.154],
    [19,-20.24,-2.08,.57,.055,.042,.119],
    [29,9.66,2.89,.574,-.102,.031,.153],
    [-13.85,12.72,1.19,.576,.086,-.078,.147]
  ],
      fmt: (value, signed = false) => money(value, signed, false),
      fmtExact: (value, signed = false) => money(value, signed, true),
      Ticker: Z,
      clamp: et,
      lerp: ct,
      smooth: V,
      damp: at,
      rng: G,
      noise: _t,
      fbm: W,
      M: gt,
      V: pt,
    });
  })((globalThis.WG = globalThis.WG || {})),
  (function (ut) {
    "use strict";
    const { clamp: et, smooth: ct, fbm: V, lerp: St } = ut,
      F = {
        HX: 62,
        HZ: 38,
        CASTLE_X: 49,
        GATE_X: 43,
        CAMP: [
          { x: -37, z: 17 },
          { x: 37, z: 17 },
        ],
        DEPOT: { x: 0, z: 26 },
        SERVICE_X: -14.94,
        ZMIN: -19,
        ZMAX: 13,
      };
    F.road = (Z, S) => {
      const j = F.CAMP[Z],
        u = F.DEPOT,
        m = j.x * 0.62,
        p = 27.5,
        r = 1 - S,
        t = Z ? 3 : -3;
      return {
        x: r * r * (u.x + t) + 2 * r * S * m + S * S * j.x,
        z: r * r * u.z + 2 * r * S * p + S * S * j.z,
      };
    };
    const _t = [0, 1].map((Z) => Array.from({ length: 41 }, (S, j) => F.road(Z, j / 40)));
    (F.ROAD_LEN = _t[1].reduce(
      (Z, S, j) => (j ? Z + Math.hypot(S.x - _t[1][j - 1].x, S.z - _t[1][j - 1].z) : 0),
      0,
    )),
      (F.roadDist = (Z, S) => {
        let j = 1e9;
        for (const u of _t)
          for (const m of u) {
            const p = (m.x - Z) ** 2 + (m.z - S) ** 2;
            p < j && (j = p);
          }
        return Math.sqrt(j);
      }),
      (F.riverZ = (Z) => -28.5 + Math.sin(Z * 0.07) * 2.6 + Math.sin(Z * 0.19 + 1) * 0.7),
      (F.WATER_Y = -0.75);
    function at(Z, S) {
      let j = (V(Z * 0.035 + 5, S * 0.035 + 3, 3) - 0.5) * 5 + (V(Z * 0.16, S * 0.16, 2) - 0.5) * 0.5;
      const u = Math.abs(Z);
      (j *= St(1, 0.55, ct(24, 12, Math.abs(S + 3)))),
        (j = St(j, 0.5, ct(17, 9, Math.hypot(u - F.CASTLE_X, S + 2)))),
        (j = St(j, 0.2, ct(9, 4, Math.hypot(u - 37, S - 17)))),
        (j = St(j, 0.2, ct(11, 6, Math.hypot(Z, S - 26)))),
        (j = St(j, 0.15, 0.75 * ct(5.4, 3.3, F.roadDist(Z, S)))),
        (j = St(j, 0.18, ct(8, 5.5, Math.hypot(u - 30.7, S-20.8)))),
        (j = St(j, 0.18, ct(38,35.5,S)*ct(24,29,S)*ct(19,15,u))),
        // Keep the service road junction level with the factory apron.
        (j = St(j, .18, Math.max(ct(24,29,S)*ct(5.4,3.13,Math.abs(Z-F.SERVICE_X)),ct(35,37,S)*ct(29,25,u)))),
        (j += ct(-31, -38, S) * 3.2 * (0.5 + V(Z * 0.08, 4, 2)));
      const m = Math.abs(S - F.riverZ(Z));
      return St(-1.7, Math.max(j, -0.35), ct(1.4, 4.2, m));
    }
    const G = 2,
      W = F.HX * 2 * G + 1,
      gt = F.HZ * 2 * G + 1,
      pt = new Float32Array(W * gt);
    for (let Z = 0; Z < gt; Z++) for (let S = 0; S < W; S++) pt[Z * W + S] = at(S / G - F.HX, Z / G - F.HZ);
    (F.height = (Z, S) => {
      const j = et((Z + F.HX) * G, 0, W - 1.001),
        u = et((S + F.HZ) * G, 0, gt - 1.001),
        m = j | 0,
        p = u | 0,
        r = j - m,
        t = u - p,
        a = p * W + m;
      return (pt[a] * (1 - r) + pt[a + 1] * r) * (1 - t) + (pt[a + W] * (1 - r) + pt[a + W + 1] * r) * t;
    }),
      (ut.World = F);
    // Relative to the HQ origin. Tilt is measured from vertical toward
    // the front. Port offsets pick an actual cell on each launcher face.
    ut.baseMounts = {
      dome:    {x: 5.02, y: 4.94, z: -5.05, tilt: .32, reach: 1.68, row: -.19, col: 0},
      laser:   {x: 5.48, y: 5.06, z:  4.06, tilt: 1.32, reach: .82, row: 0, col: 0},
      patriot: {x:-1.40, y: 5.26, z:  5.52, tilt: .75, reach: 2.48, row: -.46, col: -.46}
    };
    ut.baseEmitter = (side, kind) => {
      const dir = side ? -1 : 1, center = -F.CASTLE_X * dir;
      const {x,y,z,tilt,reach,row,col} = ut.baseMounts[kind];
      const sn = Math.sin(tilt), cs = Math.cos(tilt);
      return {x:center+dir*(x+sn*reach+cs*row), y:F.height(center,0)-.1+y+cs*reach-sn*row, z:z+col};
    };
    // Both CIWS models share a pitch hinge forward of the yaw axis.
    // Distances are in the authored mesh's local units before instance scale.
    const gun = ut.ciwsMount = Object.freeze({scale:.78, y:2.301, z:.402, bore:3.237, kick:.12});
    ut.ciwsAim = (g, p) => {
      const x=p.x-g.x, z=p.z-g.z;
      return {yaw:Math.atan2(x,z), pitch:Math.atan2(p.y-g.y-gun.y*gun.scale,
        Math.max(.01,Math.hypot(x,z)-gun.z*gun.scale))};
    };
    ut.ciwsRecoil = g => Math.max(0,1-g.fire*2.58);
    ut.ciwsMuzzle = (g, burst=ut.ciwsRecoil(g)) => {
      const length=gun.bore-gun.kick*burst;
      const reach=gun.scale*(gun.z+length*Math.cos(g.pitch));
      return {x:g.x+reach*Math.sin(g.yaw), y:g.y+gun.scale*(gun.y+length*Math.sin(g.pitch)),
        z:g.z+reach*Math.cos(g.yaw)};
    };
  })((globalThis.WG = globalThis.WG || {}));
