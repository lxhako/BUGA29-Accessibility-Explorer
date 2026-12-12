"""Optional local DGM1 raster sampling. Bare-earth estimates, never path certification."""
from __future__ import annotations
import math
from contextlib import ExitStack
from pathlib import Path

def segment_estimate(a, b, sample):
    """Sample every ~5 m; do not fill missing cells or infer a flat surface."""
    dx = (b[0]-a[0])*111195*math.cos(math.radians((a[1]+b[1])/2))
    dy = (b[1]-a[1])*111195
    distance = math.hypot(dx, dy)
    if distance < 5:
        return None
    n = max(1, math.ceil(distance/5))
    if n > 400:
        return None
    points = [(a[0]+(b[0]-a[0])*i/n, a[1]+(b[1]-a[1])*i/n) for i in range(n+1)]
    heights = sample(points)
    if len(heights)!=len(points) or any(z is None or not math.isfinite(z) for z in heights):
        return None
    changes = [y-x for x,y in zip(heights,heights[1:])]
    return {"max_grade":max(abs(z)*100/(distance/n) for z in changes),
            "ascent":sum(max(0,z) for z in changes), "descent":sum(max(0,-z) for z in changes)}

def enrich_network(network, sample):
    """Split only existing segments; never connect different mapped ways."""
    nodes = {n["id"]:n["point"] for n in network["nodes"]}
    ways, covered = [], 0
    for way in network["ways"]:
        tags = way["tags"]
        for x,y in zip(way["nodes"],way["nodes"][1:]):
            if x not in nodes or y not in nodes:
                continue
            # Bare-earth data does not represent bridges, tunnels or elevated paths.
            estimate = None
            if (tags.get("bridge","no")=="no" and tags.get("tunnel","no")=="no"
                and tags.get("layer","0")=="0" and tags.get("level","0")=="0"
                and tags.get("indoor","no")=="no" and tags.get("covered","no")=="no"):
                estimate = segment_estimate(nodes[x],nodes[y],sample)
            enriched = dict(tags)
            if estimate is not None:
                covered += 1
                for key,value in estimate.items():
                    enriched["buga:dgm_"+key] = str(round(value,3))
            ways.append({"id":len(ways)+1,"nodes":[x,y],"tags":enriched})
    return {**network,"ways":ways,"terrain":{"status":"ready" if covered else "no-coverage","segments":covered,"total":len(ways)}}

def local_terrain(network, folder:Path):
    files=sorted(p for p in folder.glob("*") if p.suffix.lower() in (".tif",".tiff") and p.is_file())[:64]
    if not files:
        return {**network,"terrain":{"status":"missing","segments":0}}
    try:
        import rasterio
        from pyproj import Transformer
    except ImportError:
        return {**network,"terrain":{"status":"dependency-missing","segments":0}}
    try:
        with ExitStack() as stack:
            rasters=[]
            for path in files:
                ds=stack.enter_context(rasterio.open(path))
                if not ds.crs or not ds.crs.is_projected or ds.count!=1 or ds.width*ds.height>25_000_000:
                    continue
                # Accept metre-based DGM tiles only, at approximately 1 m resolution.
                if ds.crs.linear_units.lower() not in ("metre","meter","metres","meters","m") or not all(.5<=abs(v)<=2 for v in ds.res):
                    continue
                rasters.append((ds,Transformer.from_crs("EPSG:4326",ds.crs,always_xy=True)))
            def sample(points):
                result=[None]*len(points)
                for ds,tr in rasters:
                    xs,ys=tr.transform([p[0] for p in points],[p[1] for p in points])
                    indices=[i for i,(x,y) in enumerate(zip(xs,ys)) if result[i] is None and ds.bounds.left<=x<ds.bounds.right and ds.bounds.bottom<y<=ds.bounds.top]
                    for i,value in zip(indices,ds.sample([(xs[i],ys[i]) for i in indices],masked=True)):
                        if not bool(value.mask[0] if hasattr(value.mask,"__len__") else value.mask):
                            z=float(value[0])
                            if math.isfinite(z) and -500<z<3000:
                                result[i]=z
                return result
            return enrich_network(network,sample)
    except (OSError,ValueError,rasterio.errors.RasterioError):
        return {**network,"terrain":{"status":"error","segments":0}}
