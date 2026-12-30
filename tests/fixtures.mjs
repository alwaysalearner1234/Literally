export const act = (kind, target = '', destination = '') => ({ kind, target, destination })
export const routes = [
  [
    act('open', 'bread'),
    act('put', 'slice', 'plate'),
    act('open', 'butter'),
    act('spread', 'butter', 'slice'),
    act('put', 'cucumber', 'plate'),
    act('put', 'top', 'plate'),
  ],
  [act('buy', 'small'), act('buy', 'butter'), act('buy', 'cucumber'), act('pay')],
  [
    act('clear', 'plate'),
    act('open', 'bread'),
    act('put', 'slice', 'plate'),
    act('open', 'jam'),
    act('spread', 'jam', 'slice'),
    act('put', 'berries', 'plate'),
  ],
  [act('open', 'bread'), act('put', 'spare', 'basket')],
  [
    act('open', 'bag'),
    act('put', 'notebook', 'bag'),
    act('put', 'pencil', 'bag'),
    act('put', 'bottle', 'pocket'),
    act('close', 'bag'),
  ],
  [act('put', 'book', 'sofa'), act('on', 'lamp'), act('pose', 'read', 'sofa')],
]
export const mockAnswer = (actions = [], reply = 'A reply from a test model.', lesson = '') => ({
  actions,
  reply,
  lesson,
})
export const openResult = (answer) =>
  Response.json({ output: [{ content: [{ type: 'output_text', text: JSON.stringify(answer) }] }] })
export const glmResult = (answer) =>
  Response.json({ choices: [{ message: { content: JSON.stringify(answer) } }] })
export const testConfig = { OPENAI_API_KEY: 'test-openai', SARVAM_API_KEY: 'test-glm' }
