import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { CharacterId, CharacterWardrobe } from '../game/types';
import { RunningBoyCharacter } from '../game/character';
import { DEFAULT_WARDROBE, getCharacterConfig } from '../game/charactersData';

interface CharacterPreview3DProps {
  characterId: CharacterId;
  wardrobe?: CharacterWardrobe;
}

export const CharacterPreview3D: React.FC<CharacterPreview3DProps> = ({
  characterId,
  wardrobe = DEFAULT_WARDROBE,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const charRef = useRef<RunningBoyCharacter | null>(null);
  const pedestalGlowRef = useRef<THREE.MeshBasicMaterial | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(
      38,
      container.clientWidth / container.clientHeight,
      0.1,
      50
    );
    camera.position.set(0, 1.22, 2.85);
    camera.lookAt(0, 0.92, 0);

    // 3-point warm/cool studio lighting
    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 1.15);
    scene.add(hemi);
    const key = new THREE.DirectionalLight(0xfff4e6, 2.3);
    key.position.set(3, 5, 4);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0x38bdf8, 1.35);
    rim.position.set(-3, 3, -3);
    scene.add(rim);

    // 3D Glowing Pedestal
    const cfg = getCharacterConfig(characterId);
    const pedestal = new THREE.Mesh(
      new THREE.CylinderGeometry(0.85, 0.95, 0.14, 24),
      new THREE.MeshStandardMaterial({ color: 0x111827, metalness: 0.85, roughness: 0.25 })
    );
    pedestal.position.y = -0.07;
    scene.add(pedestal);

    const ringMat = new THREE.MeshBasicMaterial({ color: cfg.glowColor });
    pedestalGlowRef.current = ringMat;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.87, 0.03, 8, 32), ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.01;
    scene.add(ring);

    const boy = new RunningBoyCharacter(characterId, wardrobe);
    boy.group.rotation.y = Math.PI * 0.88;
    charRef.current = boy;
    scene.add(boy.group);

    let frameId = 0;
    let lastTime = performance.now();

    const animate = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      boy.group.rotation.y += dt * 0.65;
      boy.update(dt, 9.0, 'RUN', 0, false, false, false, false, 0);

      renderer.render(scene, camera);
      frameId = requestAnimationFrame(animate);
    };
    frameId = requestAnimationFrame(animate);

    const onResize = () => {
      if (!container) return;
      camera.aspect = container.clientWidth / container.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
    };
    window.addEventListener('resize', onResize);

    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener('resize', onResize);
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  useEffect(() => {
    if (charRef.current) {
      charRef.current.setCharacter(characterId, wardrobe);
    }
    if (pedestalGlowRef.current) {
      const cfg = getCharacterConfig(characterId);
      pedestalGlowRef.current.color.setHex(cfg.glowColor);
    }
  }, [characterId, wardrobe.top, wardrobe.pant, wardrobe.shoe]);

  return <div ref={mountRef} className="w-full h-full" />;
};
