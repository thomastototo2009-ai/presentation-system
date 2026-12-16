// Classic worker allows the MediaPipe WASM loader to use importScripts.
let detector, ctx
self.onmessage = async ({ data }) => {
  const { frame, time } = data
  try {
    if (!frame) {
      const { FilesetResolver, HandLandmarker } = await import('/vision/vision_bundle.mjs')
      const runtime = await FilesetResolver.forVisionTasks(location.origin + '/vision/wasm')
      detector = await HandLandmarker.createFromOptions(runtime, {
        baseOptions: { modelAssetPath: location.origin + '/models/hand_landmarker.task' },
        runningMode: 'VIDEO',
        numHands: 2,
        minHandDetectionConfidence: 0.6,
        minHandPresenceConfidence: 0.6,
      })
      postMessage({ ready: true })
      return
    }
    const w = frame.width,
      h = frame.height
    if (!ctx || ctx.canvas.width !== w || ctx.canvas.height !== h)
      ctx = new OffscreenCanvas(w, h).getContext('2d', { willReadFrequently: true })
    ctx.setTransform(-1, 0, 0, 1, w, 0)
    ctx.drawImage(frame, 0, 0)
    const { landmarks, handedness } = detector.detectForVideo(ctx.canvas, time)
    postMessage({ time, aspect: w / h, landmarks, labels: handedness.map((h) => h[0]) })
  } catch (e) {
    postMessage({ error: e.message })
  } finally {
    frame?.close()
  }
}
