((ut)=>{const ct=ut.SIDES,F=id=>document.getElementById(id);
const r = (e) => Math.floor(e / 60) + ":" + String(Math.floor(e % 60)).padStart(2, "0");
    function t(e, n) {
      const w = e.history,
        R = 600,
        E = 96,
        D = E / 2,
        v = Math.max(1, w.length - 1),
        N = (c) => ((c / v) * R).toFixed(1),
        I = (c) => (D - c * (D - 4)).toFixed(1),
        st = (c) =>
          "M0," +
          D +
          w.map((s, x) => "L" + N(x) + "," + I(c ? Math.min(0, s.lead) : Math.max(0, s.lead))).join("") +
          "L" +
          R +
          "," +
          D +
          "Z";
      let mt = "";
      const l = Math.ceil(e.day / 9);
      return (
        w.forEach((c, s) => {
          s &&
            c.day !== w[s - 1].day &&
            (c.day - 1) % l === 0 &&
            (mt += `<line x1="${N(s)}" x2="${N(s)}" y1="0" y2="${E}" class="day"/><text x="${+N(s) > R - 44 ? R : +N(s) + 4}" y="${E + 13}"${+N(s) > R - 44 ? ' text-anchor="end"' : ""}>Day ${c.day}</text>`);
        }),
        `<figure id="chart"><figcaption><span><i style="background:#c23a34"></i>East ahead</span><span><i style="background:#2f7fcf"></i>West ahead</span></figcaption><svg viewBox="0 0 ${R} ${E + 18}" role="img" aria-label="The front over the war">${mt}<path d="${st(0)}" fill="#c23a34"/><path d="${st(1)}" fill="#2f7fcf"/><line x1="0" x2="${R}" y1="${D}" y2="${D}" class="mid"/>${n ? `<line x1="${N(n.i)}" x2="${N(n.i)}" y1="0" y2="${E}" class="lost"/>` : ""}<line id="cx" y1="0" y2="${E}" class="cross"/></svg><p id="ctip"></p></figure>`
      );
    }
    function a(e, n) {
      const w = F("chart");
      if (!w) return;
      const R = w.querySelector("svg"),
        E = e.history;
      (F("ctip").textContent = n),
        (R.onpointermove = (D) => {
          const v = R.getScreenCTM(),
            N = Math.max(
              0,
              Math.min(E.length - 1, Math.round(((D.clientX - v.e) / v.a / 600) * (E.length - 1))),
            ),
            I = E[N],
            st = (N / Math.max(1, E.length - 1)) * 600;
          F("cx").setAttribute("x1", st),
            F("cx").setAttribute("x2", st),
            w.classList.add("hot"),
            (F("ctip").textContent =
              `${r(I.t)}, day ${I.day}: ${Math.abs(I.lead) < 0.08 ? "level" : ct[I.lead > 0 ? 0 : 1].name + " " + Math.round(Math.abs(I.lead) * 100) + "% of the way to winning"}. East ${I.alive[0]} soldiers, West ${I.alive[1]}.`);
        }),
        (R.onpointerleave = () => {
          w.classList.remove("hot"), (F("ctip").textContent = n);
        });
    };

ut.chart=t;ut.bindChart=a})(WG);