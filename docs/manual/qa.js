/*
 * Layout check for the manual. Open index.html#qa (or run render.sh) and read <pre id="qa">.
 * Flags: text outside the page's safe area, clipped boxes, overlapping blocks,
 * content running into the footer, artwork outside its frame, one- or two-character last lines.
 */
function runQA() {
  const issues = []
  const say = (page, what, el) => issues.push(`${page}: ${what}${el ? ' → ' + describe(el) : ''}`)
  const describe = (el) => {
    const t = (el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 40)
    return `<${el.tagName.toLowerCase()}${el.className && typeof el.className === 'string' ? '.' + el.className.split(' ')[0] : ''}> "${t}"`
  }
  const hit = (a, b, pad = 0) => a.left < b.right - pad && b.left < a.right - pad && a.top < b.bottom - pad && b.top < a.bottom - pad
  const SAFE_X = 96

  document.querySelectorAll('.page').forEach((page) => {
    const id = page.id
    const pr = page.getBoundingClientRect()
    const foot = page.querySelector('.foot').getBoundingClientRect()

    // 1. text inside the safe area, above the footer
    page.querySelectorAll('h1,h2,p,li,td,th,kbd,b,.num,.span-label,.masthead,.foot span').forEach((el) => {
      const r = el.getBoundingClientRect()
      if (!r.width) return
      if (r.left < pr.left + SAFE_X - 0.5 || r.right > pr.right - SAFE_X + 0.5) say(id, `outside safe area x ${Math.round(r.left - pr.left)}–${Math.round(r.right - pr.left)}`, el)
      if (r.bottom > pr.bottom || r.top < pr.top) say(id, 'outside page vertically', el)
      if (!el.closest('.foot') && r.bottom > foot.top - 16) say(id, `runs into footer (bottom ${Math.round(r.bottom - pr.top)}, footer ${Math.round(foot.top - pr.top)})`, el)
    })

    // 2. clipped boxes
    page.querySelectorAll('*').forEach((el) => {
      if (el instanceof SVGElement) return
      const cs = getComputedStyle(el)
      if (cs.display === 'inline') return
      if (el.scrollWidth > el.clientWidth + 1 && el.clientWidth) say(id, `horizontal overflow ${el.scrollWidth}>${el.clientWidth}`, el)
      if (el !== page && el.scrollHeight > el.clientHeight + 1 && el.clientHeight && cs.overflow !== 'visible') say(id, `vertical clip ${el.scrollHeight}>${el.clientHeight}`, el)
    })

    // 3. overlapping siblings
    page.querySelectorAll('.g, .intro, .intro > div, .lede, .notes li, .p3, .setup, .voice, .masthead, .foot, .grid').forEach((box) => {
      const kids = [...box.children].filter((k) => k.getBoundingClientRect().width)
      for (let i = 0; i < kids.length; i++)
        for (let j = i + 1; j < kids.length; j++)
          if (hit(kids[i].getBoundingClientRect(), kids[j].getBoundingClientRect(), 0.5)) say(id, `overlap with ${describe(kids[j])}`, kids[i])
    })

    // 4. artwork inside its frame (cuffs/sleeves are meant to run off the bottom edge)
    page.querySelectorAll('figure svg').forEach((svg) => {
      const fr = svg.getBoundingClientRect()
      const s = fr.width / svg.viewBox.baseVal.width
      const name = svg.parentElement.getAttribute('data-figure')
      svg.querySelectorAll('[data-qa]:not([data-qa="cuff"]), text').forEach((g) => {
        const r = g.getBoundingClientRect()
        const m = 3 * s
        if (r.left - m < fr.left || r.right + m > fr.right || r.top - m < fr.top || r.bottom + m > fr.bottom)
          say(id, `artwork touches frame edge in "${name}" (${g.getAttribute('data-qa') || 'text'})`)
      })
      // text labels must not sit on top of a hand
      const hands = [...svg.querySelectorAll('[data-qa="hand"]')].map((g) => g.getBoundingClientRect())
      svg.querySelectorAll('text').forEach((t) => {
        const r = t.getBoundingClientRect()
        hands.forEach((h) => { if (hit(r, h, 2)) say(id, `label over hand in "${name}": "${t.textContent}"`) })
      })
    })

    // 5. widows: last line of 1–2 characters
    page.querySelectorAll('p, .notes .zh, .notes .en').forEach((el) => {
      const range = document.createRange()
      range.selectNodeContents(el)
      const rects = [...range.getClientRects()].filter((r) => r.width > 0)
      if (rects.length < 2) return
      const lastTop = Math.max(...rects.map((r) => r.top))
      const firstTop = Math.min(...rects.map((r) => r.top))
      if (lastTop - firstTop < 4) return
      const last = rects.filter((r) => Math.abs(r.top - lastTop) < 4)
      const w = Math.max(...last.map((r) => r.right)) - Math.min(...last.map((r) => r.left))
      const fs = parseFloat(getComputedStyle(el).fontSize)
      if (w < fs * 2.6) say(id, `short last line (${Math.round(w)}px)`, el)
    })

    // record the lowest content edge for the report
    const bottoms = [...page.querySelectorAll('.g, .p3, .intro')].map((e) => e.getBoundingClientRect().bottom - pr.top)
    issues.push(`${id}: content bottom ${Math.round(Math.max(...bottoms))}px, footer top ${Math.round(foot.top - pr.top)}px`)
  })
  const out = document.getElementById('qa')
  out.textContent = 'QA-BEGIN\n' + issues.join('\n') + '\nQA-END'
  return issues
}
