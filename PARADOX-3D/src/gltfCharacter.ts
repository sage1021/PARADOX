import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export interface BenchmarkPose {
  moving: boolean;
  running: boolean;
  attacking: number;
  dodge: number;
  hit: number;
  dead: boolean;
}

export interface BenchmarkCharacter {
  root: THREE.Group;
  mixer: THREE.AnimationMixer;
  clips: Record<string, THREE.AnimationClip>;
  actions: Record<string, THREE.AnimationAction>;
  activeClip: string;
  height: number;
  play(name: string, fade?: number): void;
  applyPose(pose: BenchmarkPose): void;
  update(dt: number): void;
  attachWeapon(mesh: THREE.Object3D): void;
}

const CLIP_NAMES = ['idle', 'walk', 'run', 'jump', 'fall', 'wave', 'punch', 'death', 'cheer', 'dance'] as const;

export async function loadBenchmarkCharacter(url: string): Promise<BenchmarkCharacter> {
  const loader = new GLTFLoader();
  const gltf = await loader.loadAsync(url);

  const root = gltf.scene as THREE.Group;
  root.name = 'benchmark_hero';
  root.traverse((o) => {
    if (o instanceof THREE.Mesh) {
      o.castShadow = true;
      o.receiveShadow = true;
      if (o.material) {
        const m = o.material as THREE.MeshStandardMaterial;
        if (m.map) m.map.colorSpace = THREE.SRGBColorSpace;
      }
    }
  });

  const mixer = new THREE.AnimationMixer(root);
  const clips: Record<string, THREE.AnimationClip> = {};
  for (const c of gltf.animations) clips[c.name] = c;
  const actions: Record<string, THREE.AnimationAction> = {};
  for (const name of CLIP_NAMES) {
    const clip = clips[name];
    if (clip) {
      const action = mixer.clipAction(clip);
      if (name === 'death' || name === 'jump' || name === 'punch') {
        action.setLoop(THREE.LoopOnce, 1);
        action.clampWhenFinished = true;
      } else {
        action.setLoop(THREE.LoopRepeat, Infinity);
      }
      actions[name] = action;
    }
  }

  const char: BenchmarkCharacter = {
    root,
    mixer,
    clips,
    actions,
    activeClip: '',
    height: 1.8,
    play(name: string, fade = 0.18) {
      const action = actions[name];
      if (!action) return;
      if (char.activeClip === name) return;
      const prev = char.activeClip ? actions[char.activeClip] : null;
      if (prev) prev.fadeOut(fade);
      action.reset().fadeIn(fade).play();
      char.activeClip = name;
    },
    applyPose(pose: BenchmarkPose) {
      if (pose.dead) { char.play('death'); return; }
      if (pose.attacking > 0.05) { char.play('punch'); return; }
      if (pose.dodge > 0.05) { char.play('jump'); return; }
      if (pose.moving) { char.play(pose.running ? 'run' : 'walk'); return; }
      char.play('idle');
    },
    update(dt: number) {
      mixer.update(dt);
    },
    attachWeapon(mesh: THREE.Object3D) {
      // Find right hand bone.
      let hand: THREE.Object3D | null = null;
      root.traverse((o) => {
        if (o.name && /right.*hand/i.test(o.name) && !hand) hand = o;
      });
      if (hand) (hand as THREE.Object3D).add(mesh);
      else root.add(mesh);
    },
  };

  // Start idle.
  if (actions.idle) {
    actions.idle.play();
    char.activeClip = 'idle';
  }

  return char;
}