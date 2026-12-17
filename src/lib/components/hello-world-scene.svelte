<script lang="ts">
	import { T, useTask, useThrelte } from '@threlte/core';
	import { Float, Grid, Sparkles, Text3DGeometry } from '@threlte/extras';
	import type { BufferGeometry, Group } from 'three';

	let { onReady }: { onReady?: () => void } = $props();

	const { size } = useThrelte();

	let group = $state<Group | undefined>(undefined);

	const scale = $derived.by(() => {
		const aspect = size.current.width / Math.max(size.current.height, 1);
		return Math.min(1, Math.max(0.2, aspect * 0.62));
	});

	let elapsed = 0;
	useTask(
		(delta) => {
			elapsed += delta;
			if (!group) return;
			group.rotation.y = Math.sin(elapsed * 0.55) * 0.22;
			group.rotation.x = Math.cos(elapsed * 0.42) * 0.05;
		},
		{ autoInvalidate: false }
	);

	const centerGeometry = (geometry: BufferGeometry) => {
		geometry.center();
		onReady?.();
	};

	const orbs: { position: [number, number, number]; size: number; color: string }[] = [
		{ position: [-3.4, 1.15, -0.8], size: 0.09, color: '#a3e635' },
		{ position: [3.25, 0.95, -1.1], size: 0.07, color: '#2dd4bf' },
		{ position: [2.75, -1.05, -0.4], size: 0.11, color: '#facc15' },
		{ position: [-2.9, -0.95, -0.2], size: 0.06, color: '#f8fafc' },
		{ position: [0.4, 1.55, -1.6], size: 0.05, color: '#a3e635' }
	];
</script>

<T.PerspectiveCamera makeDefault position={[0, 0.55, 7.4]} fov={40} near={0.1} far={100} />

<T.DirectionalLight position={[4, 6, 6]} intensity={1.35} color="#ecfccb" />
<T.AmbientLight intensity={0.32} />
<T.PointLight position={[-4, -2, 3]} intensity={7} color="#14b8a6" />
<T.PointLight position={[4, -3, 2]} intensity={4} color="#facc15" />

<Grid
	position={[0, -1.35, 0]}
	infiniteGrid
	cellSize={0.65}
	cellThickness={0.6}
	cellColor="#27272a"
	sectionSize={3.25}
	sectionThickness={1.1}
	sectionColor="#3f6212"
	fadeDistance={17}
	fadeStrength={1.4}
/>

<Sparkles count={90} scale={[8, 4, 3]} size={2.2} speed={0.25} opacity={0.55} color="#bef264" />

<Float speed={1.6} rotationIntensity={0.12} floatIntensity={0.55} floatingRange={[-0.06, 0.06]}>
	<T.Group bind:ref={group} {scale}>
	<T.Mesh>
			<Text3DGeometry
				text="Hello World!"
				font="/fonts/helvetiker_regular.typeface.json"
				size={0.78}
				depth={0.22}
				curveSegments={8}
				bevelEnabled
				bevelThickness={0.03}
				bevelSize={0.018}
				bevelOffset={0}
				bevelSegments={4}
				onrendered={centerGeometry}
			/>
			<T.MeshStandardMaterial color="#84cc16" metalness={0.15} roughness={0.34} emissive="#365314" emissiveIntensity={0.35} />
		</T.Mesh>

		<T.Mesh rotation={[Math.PI / 2.18, 0, 0.18]} position={[0, -1.02, -0.35]}>
			<T.TorusGeometry args={[3.05, 0.012, 12, 180]} />
			<T.MeshBasicMaterial color="#365314" transparent opacity={0.95} />
		</T.Mesh>
		<T.Mesh rotation={[Math.PI / 2.3, 0.25, -0.12]} position={[0, -0.98, -0.55]}>
			<T.TorusGeometry args={[3.55, 0.008, 12, 180]} />
			<T.MeshBasicMaterial color="#134e4a" transparent opacity={0.8} />
		</T.Mesh>

		{#each orbs as orb (orb.position.join(','))}
			<T.Mesh position={orb.position}>
				<T.IcosahedronGeometry args={[orb.size, 0]} />
				<T.MeshStandardMaterial color={orb.color} metalness={0.35} roughness={0.25} emissive={orb.color} emissiveIntensity={0.22} />
			</T.Mesh>
		{/each}
	</T.Group>
</Float>
