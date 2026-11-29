# Campus data pipeline
Run from a working dir that has osm/ (OSM API tiles t*.osm, ts*.osm), dem/ (terrarium z15 tiles), pdf/labels.json (number labels from the official campus map PDF):
1. python3 conv.py osm work      # OSM XML -> GeoJSON
2. python3 enrich.py work        # in_campus, dong, est_height_m
3. python3 dem.py work           # heightmap + base_elev_m / elev_profile_m
4. python3 match.py work         # official building numbers via georeferenced PDF labels (needs legend.py)
