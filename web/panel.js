import { readout, volumeError, modes } from './pipette.js'
const el = (id) => document.getElementById(id)

export function pipettePanel(dispatch) {
  const input = el('volumeUL')
  el('dial').onsubmit = (e) => {
    e.preventDefault()
    dispatch('Presenter', ['volume', input.valueAsNumber])
    if (!el('volumeError').textContent) input.blur()
  }
  return {
    validate(p, [action, value]) {
      if (!['adjust', 'volume'].includes(action)) return true
      const target = action === 'adjust' ? (p.volumeUL * 10 + 2 * value) / 10 : value
      const problem = volumeError(target)
      el('volumeError').textContent = problem
        ? 'Refused · ' + problem + '. Still ' + p.volumeUL.toFixed(1) + ' µL.'
        : ''
      return !problem
    },
    draw(active, p, blocked) {
      el('pipette').hidden = !active
      if (!active) {
        el('volumeError').textContent = ''
        return
      }
      const { mode, plunger, volumeUL } = p
      const { indicator, tenths } = readout(volumeUL)
      el('digits').textContent = indicator
      el('fraction').textContent = tenths
      el('pMode').textContent = mode + ' mode'
      el('pDepth').textContent = ['Rest', 'First stop', 'Second stop'][plunger]
      el('volumeReadout').textContent =
        volumeUL.toFixed(1) + ' µL = ' + Number((volumeUL / 1000).toFixed(4)) + ' mL'
      if (
        document.activeElement !== input ||
        (!el('volumeError').textContent && input.dataset.applied !== String(volumeUL))
      )
        input.value = volumeUL.toFixed(1)
      input.dataset.applied = volumeUL
      for (const control of el('pipette').querySelectorAll('input,button')) control.disabled = blocked
      for (const [i, button] of [...el('modes').children].entries())
        button.setAttribute('aria-pressed', modes[i] === mode)
      for (const button of el('plunger').querySelectorAll('button'))
        button.setAttribute('aria-pressed', Number(button.dataset.key) === plunger)
    },
  }
}
