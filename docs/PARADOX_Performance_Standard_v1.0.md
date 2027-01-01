# PARADOX — Performance & Low-End Compatibility Standard

**Status:** Approved design requirement; implementation and hardware validation pending.
**Target:** 8 GB RAM recommended; 4 GB RAM systems must remain a supported playability target.

## 1. Core principle
PARADOX must prioritize accessibility, stable performance and gameplay over expensive graphical effects. Modern dedicated GPUs may improve visual quality, but must not be a prerequisite for playing the game. Canvas 2D must remain playable with software rendering and no WebGL.

## 2. Provisional target profile
| Area | Recommended target | Low-end compatibility target |
|---|---|---|
| System RAM | 8 GB | 4 GB (close other applications; validate on real devices) |
| Resolution | 1080p | 720p |
| Frame rate | 30–60 FPS depending on hardware | Stable 30 FPS goal |
| Graphics | Medium / High where supported | Low preset, reduced effects and shadows |
| GPU | Integrated or dedicated | Basic supported integrated graphics |
| Storage | SSD preferred | HDD support where loading times remain acceptable |

These are development targets, not verified final minimum specifications. CPU model, GPU feature support, operating system overhead, drivers, cooling and storage also affect compatibility.

## 3. Rendering and visual design
- Preserve the approved illustrated 2D style. Unity, mesh and GPU-specific notes below apply only to historical prototypes. Profile canvas rendering, decoded sprite memory and frame times.
- Prefer simple materials, compact textures, texture atlases where useful, and compressed texture formats supported by the target platform.
- Limit real-time lights, shadow-casting lights, shadow distance, cascades, reflections, transparency and post-processing.
- Provide Low / Medium / High presets and allow resolution scaling.
- Low preset must disable or reduce expensive effects without removing gameplay information.
- Use LODs, frustum culling, occlusion culling where beneficial, GPU instancing where supported, and sensible batching. Measure before adding complexity.
- Avoid excessive unique materials and unnecessary draw calls.

## 4. World and asset architecture
- Build the world as modular regions/cells. Load nearby content and unload distant content safely.
- Avoid keeping the entire continent, all NPCs, vegetation and simulation systems active simultaneously.
- Use terrain and environment chunking, impostors/billboards for distant vegetation where visually acceptable, and density controls.
- Reuse meshes/materials and pool frequently spawned transient objects.
- Set asset budgets for polygon count, texture dimensions, audio size and memory; budgets must be measured on representative scenes.
- AI-generated environments must be reduced and optimized before being treated as game-ready Unity levels.

## 5. CPU and gameplay systems
- Avoid expensive work in every Update/FixedUpdate when it can be event-driven or scheduled at a lower frequency.
- Stagger enemy perception/path updates; do not run full vision checks and path recalculation for every enemy every frame.
- Cap active AI agents and simulation detail by distance/importance. Use simplified distant behavior.
- Cache component references; avoid repeated scene searches and allocations during gameplay.
- Use object pooling for repeated projectiles, effects and transient objects.
- Profile physics queries, navigation, animation and event traffic in representative combat scenes.

## 6. Memory and loading
- Treat 4 GB system RAM as a constrained environment. Keep the game's working set modest and avoid loading multiple full regions at once.
- Stream assets asynchronously where appropriate, release unused assets, and avoid duplicate copies of large textures/meshes.
- Use compressed audio and texture assets appropriate to the platform.
- Add graceful loading/unloading and memory-pressure testing; never rely on a single successful Editor run as proof.

## 7. Required quality gates
Every major module and region should be checked for: CPU frame time, GPU frame time, RAM use, loading time, draw calls, active objects, AI count and stability. Test at least: (a) 8 GB system with integrated graphics, (b) 4 GB system with basic integrated graphics, and (c) a modern dedicated-GPU system. Record actual hardware and settings.

**Acceptance rule:** 4 GB compatibility is not declared achieved until a representative playable build has been tested on a real 4 GB machine. If a feature threatens the low-end target, optimize it, simplify it, or make its visual cost optional before raising the minimum specification.

## 8. Implementation timing
Optimization is continuous, not deferred entirely to Module 19. Modules 1–7 should be profiled where feasible; Modules 8 onward must follow this standard. Module 19 remains the dedicated whole-game optimization and validation pass.