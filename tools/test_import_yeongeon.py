#!/usr/bin/env python3
"""Offline tests for the Yeongeon OSM importer and its Overpass-independent fallback."""
import importlib.util
from pathlib import Path
import unittest
from unittest import mock
from urllib.error import HTTPError

SPEC=importlib.util.spec_from_file_location(
    "import_yeongeon",Path(__file__).with_name("import_yeongeon.py"))
MODULE=importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)

XML=b"""<?xml version="1.0" encoding="UTF-8"?>
<osm version="0.6">
  <node id="1" lat="37.5800" lon="127.0010"/>
  <node id="2" lat="37.5800" lon="127.0011"/>
  <node id="3" lat="37.5801" lon="127.0011"/>
  <node id="4" lat="37.5801" lon="127.0010"/>
  <node id="5" lat="37.58005" lon="127.00105"><tag k="natural" v="tree"/></node>
  <way id="10">
    <nd ref="1"/><nd ref="2"/><nd ref="3"/><nd ref="4"/><nd ref="1"/>
    <tag k="building" v="yes"/><tag k="name:ko" v="의학도서관"/>
  </way>
  <way id="11">
    <nd ref="1"/><nd ref="2"/>
    <tag k="highway" v="footway"/>
  </way>
</osm>"""

class FakeResponse:
    def __init__(self,body):self.body=body
    def __enter__(self):return self
    def __exit__(self,*args):return False
    def read(self):return self.body

class YeongeonImporterTests(unittest.TestCase):
    def test_osm_api_xml_becomes_overpass_compatible_elements(self):
        with mock.patch.object(MODULE,"urlopen",return_value=FakeResponse(XML)):
            raw=MODULE.request_osm_map(37.5765,126.996,37.5845,127.0065)
        ways=[e for e in raw["elements"] if e["type"]=="way"]
        self.assertEqual(len(ways),2)
        building=next(w for w in ways if w["tags"].get("building"))
        self.assertEqual(building["tags"]["name:ko"],"의학도서관")
        self.assertEqual(len(building["geometry"]),5)
        tree=next(e for e in raw["elements"] if e["type"]=="node" and e["tags"].get("natural")=="tree")
        self.assertEqual(tree["id"],5)

    def test_osm_api_retries_transient_503(self):
        failure=HTTPError("https://api.openstreetmap.org",503,"busy",{},None)
        with mock.patch.object(MODULE,"urlopen",side_effect=failure) as opened, \
             mock.patch.object(MODULE.time,"sleep"):
            with self.assertRaises(MODULE.TemporaryProviderError):
                MODULE.request_osm_map(37.5765,126.996,37.5845,127.0065)
        self.assertEqual(opened.call_count,3)

    def test_osm_footprints_are_clipped_to_region(self):
        rect=(0.0,0.0,10.0,10.0)
        ring=[[-5,2],[5,2],[5,8],[-5,8]]
        clipped=MODULE.clip_ring(ring,rect)
        self.assertEqual(len(clipped),4)
        self.assertTrue(all(0<=x<=10 and 0<=z<=10 for x,z in clipped))

    def test_osm_roads_split_at_bbox_edges(self):
        paths=MODULE.clip_path([[-5,5],[5,5],[15,5]],(0,0,10,10))
        self.assertEqual(len(paths),1)
        self.assertEqual(paths[0],[[0.0,5.0],[5,5],[10.0,5.0]])

    def test_known_official_building_alias(self):
        self.assertEqual(MODULE.official_id({"name:ko":"의학도서관"}),"4")

if __name__=="__main__":
    unittest.main()
