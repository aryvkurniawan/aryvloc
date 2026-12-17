<script lang="ts">
	import { Canvas } from '@threlte/core';
	import { OrbitControls } from '@threlte/extras';
	import * as THREE from 'three';
	import HelloWorldScene from '$lib/components/hello-world-scene.svelte';

	let { onReady }: { onReady?: () => void } = $props();
</script>

<Canvas
	dpr={[1, 2]}
	createRenderer={(canvas) => new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })}
>
	<HelloWorldScene {onReady} />
	<OrbitControls
		enablePan={false}
		enableDamping
		dampingFactor={0.08}
		minDistance={4.2}
		maxDistance={10}
		minPolarAngle={Math.PI / 3.1}
		maxPolarAngle={Math.PI / 1.65}
	/>
</Canvas>
