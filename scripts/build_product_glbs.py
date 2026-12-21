"""
Build uncompressed glTF 2.0 (.glb) 3D packaging models with embedded real product textures
for WAKE Korea Showroom & connect-ai-motion remotion/three-model.
Run with: blender -b --factory-startup -P build_product_glbs.py
"""
import math
import os
import json
import bpy
import bmesh
from mathutils import Vector

OUT_DIR = r"c:\Users\이소영\웨이크코리아\wake-web3d\public\models"
PROD_DIR = r"c:\Users\이소영\웨이크코리아\wake-web3d\public\products"
OFFICIAL_JSON = r"c:\Users\이소영\웨이크코리아\wake-web3d\src\data\official_products.json"
os.makedirs(OUT_DIR, exist_ok=True)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def hex_rgba(h):
    h = h.lstrip("#")
    r, g, b = int(h[0:2], 16) / 255.0, int(h[2:4], 16) / 255.0, int(h[4:6], 16) / 255.0
    # sRGB to linear
    def lin(c):
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    return (lin(r), lin(g), lin(b), 1.0)


def make_pbr(name, color_hex, roughness=0.35, metallic=0.0, coat=0.2):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    bsdf = m.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = hex_rgba(color_hex)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = coat
    return m


def make_tex_mat(name, img_path, roughness=0.28, metallic=0.05, coat=0.25):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    tex = nt.nodes.new("ShaderNodeTexImage")
    img = bpy.data.images.load(img_path)
    img.pack()
    tex.image = img
    nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = coat
    return m


def add_textured_box(name, w, h, d, front_img, body_hex, loc=(0, 0, 0), rot_z=0.0, bevel=0.018):
    """Creates a realistic beveled packaging box with crisp UV-mapped front & back label panels."""
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=(w, d, h), verts=bm.verts)
    bmesh.ops.bevel(bm, geom=list(bm.edges), offset=bevel, segments=3, affect="EDGES")
    bm.to_mesh(mesh)
    bm.free()

    ob = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(ob)
    ob.location = (loc[0], loc[1], loc[2] + h * 0.5)
    ob.rotation_euler = (0, 0, rot_z)

    body_mat = make_pbr(name + "_body", body_hex, roughness=0.32, metallic=0.12, coat=0.3)
    front_mat = make_tex_mat(name + "_front", front_img, roughness=0.24, metallic=0.04, coat=0.35)
    ob.data.materials.append(body_mat)
    ob.data.materials.append(front_mat)

    # Create clean planar UV on the -Y (front) and +Y (back) main faces
    uv_layer = mesh.uv_layers.new(name="UVMap")
    for poly in mesh.polygons:
        ny = poly.normal.y
        if abs(ny) > 0.92:
            poly.material_index = 1
            for li in poly.loop_indices:
                v = mesh.vertices[mesh.loops[li].vertex_index].co
                u = (v.x / w) + 0.5
                if ny > 0:
                    u = 1.0 - u
                vv = (v.z / h) + 0.5
                uv_layer.data[li].uv = (max(0.0, min(1.0, u)), max(0.0, min(1.0, vv)))
        else:
            poly.material_index = 0
            for li in poly.loop_indices:
                uv_layer.data[li].uv = (0.0, 0.0)
    return ob


def add_cylinder_bottle(name, radius, height, label_img, body_hex, cap_hex, cap_ratio=0.24, loc=(0, 0, 0),
                        uv_u0=0.0, uv_u1=1.0, uv_v0=0.0, uv_v1=1.0, label_wrap_frac=0.58):
    """Creates a luxury cylindrical jar or bottle (WAYXEL Cream / Booster / CleanZyme bottle) with clean wrap label."""
    segs = 56
    body_h = height * (1.0 - cap_ratio)
    cap_h = height * cap_ratio

    # Main body cylinder with dense geometry for wireframe effect
    bpy.ops.mesh.primitive_cylinder_add(vertices=segs, radius=radius, depth=body_h, location=(loc[0], loc[1], loc[2] + body_h * 0.5))
    body = bpy.context.active_object
    body.name = name + "_body"
    bpy.ops.object.shade_smooth()

    metal_mat = make_pbr(name + "_metal", body_hex, roughness=0.22, metallic=0.78, coat=0.45)
    label_mat = make_tex_mat(name + "_label", label_img, roughness=0.25, metallic=0.35, coat=0.4)
    body.data.materials.append(metal_mat)
    body.data.materials.append(label_mat)

    me = body.data
    if not me.uv_layers:
        me.uv_layers.new(name="UVMap")
    uv_layer = me.uv_layers.active

    half_ang = math.pi * label_wrap_frac
    for poly in me.polygons:
        if abs(poly.normal.z) < 0.5:
            # Side face: check angle around -Y front center (atan2(x, -y))
            c = poly.center
            ang = math.atan2(c.x, -c.y)
            if abs(ang) <= half_ang:
                poly.material_index = 1
                for li in poly.loop_indices:
                    v = me.vertices[me.loops[li].vertex_index].co
                    va = math.atan2(v.x, -v.y)
                    u_norm = (va + half_ang) / (2.0 * half_ang)
                    v_norm = (v.z / body_h) + 0.5
                    u = uv_u0 + (uv_u1 - uv_u0) * max(0.0, min(1.0, u_norm))
                    vv = uv_v0 + (uv_v1 - uv_v0) * max(0.0, min(1.0, v_norm))
                    uv_layer.data[li].uv = (u, vv)
            else:
                poly.material_index = 0
        else:
            poly.material_index = 0

    # Metallic cap
    cap_r = radius * (0.98 if radius > 0.45 else 0.92)
    bpy.ops.mesh.primitive_cylinder_add(vertices=segs, radius=cap_r, depth=cap_h, location=(loc[0], loc[1], loc[2] + body_h + cap_h * 0.5))
    cap = bpy.context.active_object
    cap.name = name + "_cap"
    bpy.ops.object.shade_smooth()
    cap.data.materials.append(make_pbr(name + "_cap_mat", cap_hex, roughness=0.18, metallic=0.85, coat=0.5))

    # Subtle navy luxury band near base
    bpy.ops.mesh.primitive_cylinder_add(vertices=segs, radius=radius * 1.005, depth=height * 0.035, location=(loc[0], loc[1], loc[2] + height * 0.06))
    band = bpy.context.active_object
    band.name = name + "_band"
    bpy.ops.object.shade_smooth()
    band.data.materials.append(make_pbr(name + "_navy", "#141d5c", roughness=0.25, metallic=0.4, coat=0.5))
    return body


def export_glb(filename):
    path = os.path.join(OUT_DIR, filename)
    bpy.ops.export_scene.gltf(
        filepath=path,
        export_format="GLB",
        export_draco_mesh_compression_enable=False,
        export_materials="EXPORT",
        export_image_format="AUTO",
        export_yup=True,
    )
    print("Exported", filename, os.path.getsize(path), "bytes")


def main():
    crop_dir = os.path.join(OUT_DIR, "_tex")

    # 1. Blackzyme+ (box + 2 leaning stick packs)
    clear_scene()
    add_textured_box("BlackzymeBox", 1.85, 1.25, 0.44, os.path.join(crop_dir, "blackzyme_box.jpg"), "#1e1a18", loc=(0.12, 0.0, 0.0))
    add_textured_box("Stick1", 0.22, 0.96, 0.055, os.path.join(crop_dir, "blackzyme_stick.jpg"), "#241e19", loc=(-0.98, -0.18, 0.0), rot_z=0.14, bevel=0.008)
    add_textured_box("Stick2", 0.22, 0.96, 0.055, os.path.join(crop_dir, "blackzyme_stick.jpg"), "#241e19", loc=(-0.74, -0.22, 0.0), rot_z=0.06, bevel=0.008)
    export_glb("blackzyme.glb")

    # 2. WAYXEL Barrier Repair Cream (brushed silver luxury jar)
    clear_scene()
    add_cylinder_bottle("WayxelCream", radius=0.72, height=1.08, label_img=os.path.join(crop_dir, "wayxel_cream_label.jpg"),
                        body_hex="#cfd4dc", cap_hex="#dde2ea", cap_ratio=0.34, label_wrap_frac=0.56)
    export_glb("wayxel-cream.glb")

    # 3. WAYXEL Signal Booster (tall metallic cylindrical bottle)
    clear_scene()
    add_cylinder_bottle("WayxelBooster", radius=0.38, height=1.88, label_img=os.path.join(crop_dir, "wayxel_booster_label.jpg"),
                        body_hex="#d4d9e2", cap_hex="#e4e8ef", cap_ratio=0.24, label_wrap_frac=0.55)
    export_glb("wayxel-booster.glb")

    # 4. WAKE WAVE FIT (azure/gold wellness drink box)
    clear_scene()
    add_textured_box("WaveFitBox", 1.88, 1.18, 0.56, os.path.join(crop_dir, "wavefit_box.jpg"), "#198cc4", bevel=0.02)
    export_glb("wave-fit.glb")

    # 5. WAKE CLEAN ZYME (white/teal box + 120ml drink bottle standing right beside it)
    clear_scene()
    add_textured_box("CleanZymeBox", 1.65, 1.04, 0.52, os.path.join(crop_dir, "cleanzyme_box.jpg"), "#22b2ad", loc=(-0.22, 0.0, 0.0), bevel=0.018)
    add_cylinder_bottle("CleanZymeBottle", radius=0.24, height=0.88, label_img=os.path.join(crop_dir, "cleanzyme_bottle.jpg"),
                        body_hex="#f2f6f7", cap_hex="#ffffff", cap_ratio=0.22, loc=(0.92, -0.14, 0.0), label_wrap_frac=0.62)
    export_glb("cleanzyme.glb")

    # 6. Also build 3D .glb packaging models for the additional official wakekor.co.kr products
    if os.path.exists(OFFICIAL_JSON):
        official = json.load(open(OFFICIAL_JSON, encoding="utf-8"))
        # Map known flagship IDs so we don't duplicate
        skip_ids = {"A00023", "A00022", "A00164", "A00165", "A00201", "A00200", "A00177"}
        for item in official:
            pid = item["id"]
            if pid in skip_ids:
                continue
            img_rel = item["image"].replace("./", "")
            img_abs = os.path.join(r"c:\Users\이소영\웨이크코리아\wake-web3d\public", img_rel)
            if not os.path.exists(img_abs):
                continue
            clear_scene()
            if item["wing"] == "beauty":
                add_cylinder_bottle(f"Prod_{pid}", radius=0.42, height=1.65, label_img=img_abs,
                                    body_hex="#d6dae2", cap_hex="#e6eaf0", cap_ratio=0.24, label_wrap_frac=0.58)
            else:
                add_textured_box(f"Prod_{pid}", 1.55, 1.38, 0.48, img_abs, "#1f2e36", bevel=0.02)
            export_glb(f"{pid}.glb")


if __name__ == "__main__":
    main()
