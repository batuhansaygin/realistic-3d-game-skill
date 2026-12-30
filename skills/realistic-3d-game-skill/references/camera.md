# Camera: from light to picture

Order of a post chain ([camera-chain.js](../assets/camera-chain.js) does this):

`scene (linear HDR) -> ambient occlusion -> reflections -> air -> depth of field -> motion blur -> glare -> tone curve + sRGB -> grade -> antialias -> dither`

Merge passes: occlusion, blur, glare and tone curve can be one final full-screen shader. Every full-resolution pass costs bandwidth, which is what weak GPUs lack.

## Tone curve and exposure
- Set exposure first, on a grey card or sunlit concrete, with post off. Then judge colours.
- AgX and Neutral keep saturated lamps from turning into flat colour; ACES is contrasty and shifts hue. AgX is flat on purpose: it wants a grade.
- Eyes adapt: follow scene brightness slowly (about 1 s to brighter, several to darker), and only partly, or night looks like day.

## Colour grading
Small moves: contrast, a little saturation, cool shadows against warm light. Use a LUT (`LUTPass`) when an artist delivers one. If the grade does more than about 10 %, the lighting is wrong. A grade cannot make noon into sunset.

## Bloom
- It is glare in lens and eye, so only things far brighter than a sunlit white wall may cause it. Threshold relative to that wall, not "1.0".
- An HDR sky contains a sun thousands of times brighter than paper. Without a cap per pixel, bloom turns the whole frame into fog.
- Total added energy a few percent. If you notice the bloom, it is too much.

## Motion blur
- Length = velocity x **shutter time** (about 1/125 s), not x frame time; otherwise it changes with the frame rate.
- Reconstruct velocity from depth and the previous camera matrix; add object motion for things that move themselves. A car seen from a chase camera stays sharp, the road does not.
- No blur across a cut, a teleport or a rewind. Offer an off switch: some people get sick.

## Depth of field
For photo mode, menus and replays. In play it blurs what the player wants to look at. Use real lens numbers: focal length, f-stop, focus distance.

## Path tracing
Not a real-time feature on ordinary hardware. Two good uses: a photo mode that accumulates samples while nothing moves (`three-gpu-pathtracer`), and a **reference** picture to check your real-time light against.

## Camera behaviour
- Vertical field of view 45 to 60 degrees for a chase view, matched to the seat for a cockpit. Wide angles fake speed and bend objects.
- Follow with a critically damped spring, framerate-independent: `k = 1 - exp(-dt / tau)`.
- Shake comes from what happened (kerb, bump, gust), measured in the simulation, not from random numbers.
- The sense of speed comes mostly from near detail passing by: posts, grass, seams, spray.
