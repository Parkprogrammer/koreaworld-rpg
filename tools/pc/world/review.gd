# Independent check of the actual converted UE inputs. Uses the preview's
# materials for inspection. It does not measure or imitate Unreal rendering.
extends SceneTree

const SURFACES = ["soil", "water", "road", "facade", "facade", "facade", "", ""]
var base_path: String
var samples: Dictionary
var assets := {}
var paints := {}
var tex := {}
var lamps: Array[StandardMaterial3D] = []
var count := 0

func _initialize() -> void:
	run.call_deferred()

# UE north,east,up to preview east,up,south
func point(v, i: int) -> Vector3:
	return Vector3(v[i+1],v[i+2],-v[i])

func load_mesh(data: PackedByteArray, start: int, size_bytes: int) -> ArrayMesh:
	var nv := data.decode_u32(start+4)
	var ni := data.decode_u32(start+8)
	assert(data.slice(start,start+4).get_string_from_ascii() == "KWM1")
	assert(nv > 0 and ni > 0 and ni % 3 == 0 and data.decode_u32(start+12) == 14)
	assert(size_bytes == 16+nv*56+ni*4)
	var first := start+16
	var floats := data.slice(first, first+nv*56).to_float32_array()
	var indices := data.slice(first+nv*56, start+size_bytes).to_int32_array()
	var vertices := PackedVector3Array()
	var normals := PackedVector3Array()
	var u0 := PackedVector2Array()
	var u1 := PackedVector2Array()
	var colors := PackedColorArray()
	vertices.resize(nv)
	normals.resize(nv)
	colors.resize(nv)
	u0.resize(nv)
	u1.resize(nv)
	for i in nv:
		var a := i*14
		vertices[i] = Vector3(floats[a+1],floats[a+2],-floats[a])*0.01
		var n := Vector3(floats[a+4],floats[a+5],-floats[a+3])
		normals[i] = n.normalized() if n.length_squared() > 0.0001 else Vector3.UP
		u0[i] = Vector2(floats[a+6],floats[a+7])
		u1[i] = Vector2(floats[a+8],floats[a+9])
		colors[i] = Color(floats[a+10],floats[a+11],floats[a+12],floats[a+13])
	for i in range(0,ni,3):
		var b := indices[i+1]
		indices[i+1] = indices[i+2]
		indices[i+2] = b
	var arrays := []
	arrays.resize(Mesh.ARRAY_MAX)
	arrays[Mesh.ARRAY_VERTEX] = vertices
	arrays[Mesh.ARRAY_NORMAL] = normals
	arrays[Mesh.ARRAY_TEX_UV] = u0
	arrays[Mesh.ARRAY_TEX_UV2] = u1
	arrays[Mesh.ARRAY_COLOR] = colors
	arrays[Mesh.ARRAY_INDEX] = indices
	var mesh := ArrayMesh.new()
	mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arrays)
	count += ni / 3
	return mesh

func texture(row: Dictionary) -> Texture2D:
	if tex.has(row.name): return tex[row.name]
	var raw := FileAccess.get_file_as_bytes(base_path+"/Textures/"+row.name+".kwt")
	var width := raw.decode_u32(4)
	var height := raw.decode_u32(8)
	var normal := raw.decode_u32(12) == 2
	assert(raw.slice(0,4).get_string_from_ascii() == "KWT1" and raw.size() == 24+width*height*4)
	var bytes := raw.slice(24)
	for i in range(0,bytes.size(),4):
		var r := bytes[i]
		bytes[i] = bytes[i+2]
		bytes[i+2] = r
		if normal: bytes[i+1] = 255 - bytes[i+1]
	var image := Image.create_from_data(width,height,false,Image.FORMAT_RGBA8,bytes)
	image.generate_mipmaps(normal)
	tex[row.name] = ImageTexture.create_from_image(image)
	return tex[row.name]

func colour(part: Dictionary = {}) -> StandardMaterial3D:
	var mat := StandardMaterial3D.new()
	mat.vertex_color_use_as_albedo = true
	mat.albedo_color = Color("#dededb")
	mat.roughness = part.get("roughness",.81)
	mat.metallic = part.get("metal",0)
	mat.metallic_specular = part.get("specular",.4)
	if part.get("twoSided",false): mat.cull_mode = BaseMaterial3D.CULL_DISABLED
	var textures: Dictionary = part.get("maps",{})
	if textures.has("albedo"): mat.albedo_texture = texture(textures.albedo)
	if textures.has("normal"):
		mat.normal_enabled = true
		mat.normal_texture = texture(textures.normal)
		mat.normal_scale = part.get("normalScale",1.0)
	if textures.has("orm"):
		mat.roughness_texture = texture(textures.orm)
		mat.roughness_texture_channel = BaseMaterial3D.TEXTURE_CHANNEL_GREEN
		mat.metallic_texture = mat.roughness_texture
		mat.metallic_texture_channel = BaseMaterial3D.TEXTURE_CHANNEL_BLUE
	if textures.has("ao"):
		mat.ao_enabled = true
		mat.ao_texture = texture(textures.ao)
		mat.ao_on_uv2 = textures.ao.uv == 1
	if part.has("emission"):
		var e: Array = part.emission
		if e.max() > 0:
			mat.emission_enabled = true
			mat.emission = Color(e[0],e[1],e[2]).linear_to_srgb()
			if textures.has("glow"):
				mat.emission_operator = BaseMaterial3D.EMISSION_OP_MULTIPLY
				mat.emission_texture = texture(textures.glow)
			lamps.append(mat)
	var alpha: String = part.get("alpha","")
	if alpha == "Blend":
		mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	elif alpha.begins_with("Mask"):
		mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA_SCISSOR
		mat.alpha_scissor_threshold = float(alpha.substr(4)) / 1000000.0
	return mat

func add_region(stage: Node3D, bytes: PackedByteArray) -> void:
	assert(bytes.slice(0,4).get_string_from_ascii() == "KWR1")
	var offset := 16
	for i in bytes.decode_u32(12):
		var surface: String = SURFACES[bytes.decode_u32(offset)]
		var length := bytes.decode_u32(offset+4)
		offset += 8
		var value := MeshInstance3D.new()
		value.mesh = load_mesh(bytes, offset, length)
		value.material_override = paints[surface]
		stage.add_child(value)
		offset += length
	assert(offset == bytes.size())

func batch(stage: Node3D, placements: Dictionary) -> void:
	for id in placements:
		assert(assets.has(id), "Missing model "+id)
		var variant: Dictionary = assets[id]
		for part in variant.parts:
			var bytes := FileAccess.get_file_as_bytes(base_path+"/Meshes/"+part.name+".kwm")
			var multi := MultiMesh.new()
			multi.transform_format = MultiMesh.TRANSFORM_3D
			multi.mesh = load_mesh(bytes, 0, bytes.size())
			if part.get("maps",{}).has("normal"):
				var tool := SurfaceTool.new()
				tool.create_from(multi.mesh,0)
				tool.generate_tangents()
				multi.mesh = tool.commit()
			var transforms: Array = placements[id]
			multi.instance_count = transforms.size()
			for i in transforms.size(): multi.set_instance_transform(i,transforms[i])
			var node := MultiMeshInstance3D.new()
			node.multimesh = multi
			node.material_override = colour(part)
			stage.add_child(node)

func dress(stage: Node3D, layout: Dictionary) -> void:
	var placements := {}
	for item in layout.instances:
		if not placements.has(item.asset): placements[item.asset] = []
		var rotation := Basis(Vector3.UP,deg_to_rad(-item.yaw))
		var s := abs_scale(item.scale)
		placements[item.asset].append(Transform3D(rotation.scaled_local(s),point(item.location,0)*0.01))
	batch(stage,placements)

func abs_scale(v: Array) -> Vector3:
	return Vector3(v[1],v[2],v[0])

func vector(bytes: PackedByteArray, offset: int) -> Vector3:
	return Vector3(bytes.decode_float(offset+4),bytes.decode_float(offset+8),-bytes.decode_float(offset))

func bodies(stage: Node3D, bytes: PackedByteArray) -> void:
	var placements := {}
	var driver := bytes.decode_u32(20) == 2
	var who := bytes.slice(128,160).get_string_from_ascii()
	if who != "":
		var id := ("fleet/" if driver else "crowd/")+who
		var angle := deg_to_rad(-bytes.decode_float(44))
		var rotation := Basis.from_euler(Vector3(deg_to_rad(bytes.decode_float(160)),angle,deg_to_rad(bytes.decode_float(164))))
		if driver: rotation = rotation * Basis(Vector3.UP,PI)
		placements[id] = [Transform3D(rotation,vector(bytes,32)*.01)]
	for i in bytes.decode_u32(24):
		var at := 192+i*64
		var prefix := "crowd/" if bytes.decode_u32(at+4) == 1 else "traffic/"
		var key := prefix + bytes.slice(at+32,at+64).get_string_from_ascii()
		if not placements.has(key): placements[key] = []
		var facing := Basis(Vector3.UP,deg_to_rad(-bytes.decode_float(at+20)))
		placements[key].append(Transform3D(facing.scaled(Vector3.ONE*bytes.decode_float(at+28)),vector(bytes,at+8)*.01))
	batch(stage,placements)

func light_scene(stage: Node3D, frame: PackedByteArray) -> void:
	var sky := ProceduralSkyMaterial.new()
	var env := Environment.new()
	var world := WorldEnvironment.new()
	var key := DirectionalLight3D.new()
	env.sky = Sky.new()
	env.sky.sky_material = sky
	env.background_mode = Environment.BG_SKY
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.reflected_light_source = Environment.REFLECTION_SOURCE_DISABLED
	env.fog_enabled = true
	env.tonemap_mode = Environment.TONE_MAPPER_ACES
	world.environment = env
	stage.add_child(world)
	stage.add_child(key)
	var sun := frame.decode_float(92)
	var light := smoothstep(-6.0, 7.0, sun)
	var low := smoothstep(0.0, 1.0, 1.0 - absf(light - 0.66) * 2.5)
	var elevation := sun if sun >= 0 else frame.decode_float(168)
	var az := frame.decode_float(96 if sun >= 0 else 172)
	var lunar := frame.decode_float(176) * smoothstep(0.0, 12.0, frame.decode_float(168))
	key.shadow_enabled = elevation > 0
	key.shadow_bias = 0.03
	key.shadow_normal_bias = 1.3
	key.rotation = Vector3(-deg_to_rad(elevation),PI-deg_to_rad(az),0)
	key.light_color = Color("#95b7e0").lerp(Color("#fff0d7"), light).lerp(Color("#ffb16c"), low)
	key.light_energy = lerpf(0.25*lunar, 0.59, light)
	key.directional_shadow_max_distance = 640
	env.background_energy_multiplier = 0.82
	sky.sky_top_color = Color("#101932").lerp(Color("#6299cc"), light)
	sky.sky_horizon_color = Color("#2b435a").lerp(Color("#d8e5e6"),light).lerp(Color("#ffce9f"),low)
	sky.ground_horizon_color = sky.sky_horizon_color
	sky.ground_bottom_color = sky.sky_horizon_color
	env.ambient_light_color = Color("#7396c2").lerp(Color("#deedff"),light)
	env.ambient_light_energy = lerpf(0.20, 0.37, light)
	env.fog_light_color = sky.sky_horizon_color
	env.fog_density = lerpf(0.00098, 0.00043, light)
	env.fog_sky_affect = 0.3
	for shader in ["facade","road","water"]:
		paints[shader].set_shader_parameter("night",1.0-light)
	for lamp in lamps: lamp.emission_energy_multiplier = lerpf(1.0,.12,light)
	if frame.decode_u32(124) != 0:
		var room := 192+frame.decode_u32(24)*64
		var ambient := frame.decode_float(room+8)
		key.light_energy = ambient*.5
		key.shadow_enabled = false
		env.fog_enabled = false
		env.ambient_light_energy = ambient
		for i in frame.decode_u32(room+4):
			var at := room+16+i*32
			var bulb := OmniLight3D.new()
			bulb.position = vector(frame,at)*.01
			bulb.light_color = Color(frame.decode_float(at+12),frame.decode_float(at+16),frame.decode_float(at+20))
			bulb.omni_range = frame.decode_float(at+28)*.01
			# Approximate preview renderer energy from the recorded candela.
			bulb.light_energy = frame.decode_float(at+24)*.095
			stage.add_child(bulb)

func run() -> void:
	var args := OS.get_cmdline_user_args()
	if args.size() < 4:
		printerr("Pass absolute pack and output directories, period and site(s)")
		quit(1)
		return
	base_path = args[0]
	var dest := args[1]
	var period := args[2]
	DirAccess.make_dir_recursive_absolute(dest)
	var document: Dictionary = JSON.parse_string(FileAccess.get_file_as_string(base_path+"/World.json"))
	for entry in document.groups:
		for variant in entry.variants:
			if not variant.parts.is_empty():
				assets[entry.id] = variant
				break
	var visits := base_path+"/Visits/"
	samples = JSON.parse_string(FileAccess.get_file_as_string(visits+"Index.json"))
	paints[""] = colour()
	for shader in ["soil","water","road","facade"]:
		paints[shader] = ShaderMaterial.new()
		paints[shader].shader = load("res://"+shader+".gdshader")
	var places: Array = Array(args.slice(3))
	if places == ["all"]:
		places = samples.places.map(func(row): return row.key)
	for place in places:
		var stage := Node3D.new()
		root.add_child(stage)
		count = 0
		var periods := ["day","evening","night"] if period == "all" else [period]
		for time in periods:
			var path: String = visits+place+"-"+time+".kwf"
			if period == "record": path = dest+"/"+place+".kwf"
			var bytes := FileAccess.get_file_as_bytes(path)
			var start := 192+64*bytes.decode_u32(24)
			var inside := bytes.decode_u32(124) != 0
			var extra := 16+32*bytes.decode_u32(start+4) if inside else 0
			assert(bytes.slice(0,4).get_string_from_ascii() == "KWF2" and bytes.size() == start+extra)
			if inside:
				add_region(stage,FileAccess.get_file_as_bytes(dest+"/"+place+".kwr"))
			elif time == periods[0]:
				var name := visits+"Regions/%d_%d" % [bytes.decode_s32(12),bytes.decode_s32(16)]
				add_region(stage,FileAccess.get_file_as_bytes(name+".kwr"))
				dress(stage,JSON.parse_string(FileAccess.get_file_as_string(name+".json")).layout)
			var shot := Node3D.new()
			stage.add_child(shot)
			bodies(shot,bytes)
			light_scene(shot,bytes)
			var camera := Camera3D.new()
			shot.add_child(camera)
			camera.fov = bytes.decode_float(84)
			camera.near = .08
			camera.far = 4000
			camera.position = vector(bytes,48)*.01
			camera.look_at(camera.position+vector(bytes,60),vector(bytes,72))
			camera.make_current()
			for i in 3: await RenderingServer.frame_post_draw
			var image := root.get_texture().get_image()
			var output: String = dest+"/"+place+"-"+time+".png"
			if image.save_png(output) != OK:
				quit(1)
				return
			print("Checked ",place," ",time," ",image.get_size()," ",count," source faces")
			shot.queue_free()
			await process_frame
		stage.queue_free()
		await process_frame
		tex.clear()
		lamps.clear()
	quit(0)
