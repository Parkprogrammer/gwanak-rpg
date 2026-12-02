import unittest
from mapillary_report import validate, summarize, validate_inventory

class ReportTest(unittest.TestCase):
    def setUp(self):
        self.campus = {"campus": "yeongeon", "origin": [127, 37.58], "b": [{}], "r": [{}]}
        self.dry = {"queries": 1, "samples": [[127.001, 37.58]]}

    def test_valid_sample(self):
        self.assertEqual(validate(self.campus, self.dry, "yeongeon"), 1)

    def test_wrong_region(self):
        with self.assertRaises(ValueError):
            validate(self.campus, self.dry, "gwanak")

    def test_zero_samples(self):
        with self.assertRaises(ValueError):
            validate(self.campus, {"queries": 0, "samples": []}, "yeongeon")

    def test_wrong_coordinate_frame(self):
        with self.assertRaises(ValueError):
            validate(self.campus, {"queries": 1, "samples": [[126, 37]]}, "yeongeon")

    def test_empty_coverage(self):
        self.assertIn("no images returned", summarize({"provider":"Mapillary","query_count":1,"unique_images":0,"buildings":[]}, "yeongeon"))

    def test_metadata_not_photo_review(self):
        result = summarize({"provider":"Mapillary","query_count":2,"unique_images":1,"buildings":[{"building":"4","candidates":[{"id":"123"}]}]}, "yeongeon")
        self.assertIn("metadata collected", result)
        self.assertIn("not performed", result)
        self.assertIn("| 4 | 1 | Unreviewed |", result)

    def test_inconsistent_ids(self):
        with self.assertRaises(ValueError):
            summarize({"provider":"Mapillary","query_count":1,"unique_images":0,"buildings":[{"candidates":[{"id":"123"}]}]}, "yeongeon")

    def inventory_fixture(self):
        campus = {"campus":"yeongeon","origin":[127,37.58],
                  "b":[{"d":"4","n":"Library","c":[1,2]},
                       {"n":"Street","c":[3,4]}],"r":[{}]}
        dry = {"queries":1,"samples":[[127.001,37.58]],"buildings":["4",None],"campus_sha256":"a"*64}
        data = {"query_count":1,"samples":[[127.001,37.58]],"campus_sha256":"a"*64,"buildings":[
            {"building":"4","name":"Library","center":[1,2]},
            {"building":None,"name":"Street","center":[3,4]}]}
        return campus, dry, data

    def test_fresh_inventory_matches_map(self):
        self.assertEqual(validate_inventory(*self.inventory_fixture(), "yeongeon", "a"*64), 2)

    def test_historical_extra_building_rejected(self):
        campus, dry, data = self.inventory_fixture()
        data["buildings"].append({"building":None,"name":"Old","center":[5,6]})
        with self.assertRaises(ValueError):
            validate_inventory(campus, dry, data, "yeongeon", "a"*64)

    def test_changed_center_rejected(self):
        campus, dry, data = self.inventory_fixture()
        data["buildings"][0]["center"] = [2,2]
        with self.assertRaises(ValueError):
            validate_inventory(campus, dry, data, "yeongeon", "a"*64)

    def test_query_count_mismatch_rejected(self):
        campus, dry, data = self.inventory_fixture()
        data["query_count"] = 2
        with self.assertRaises(ValueError):
            validate_inventory(campus, dry, data, "yeongeon", "a"*64)

    def test_gwanak_selected_subset(self):
        campus, dry, data = self.inventory_fixture()
        campus["campus"] = "gwanak"
        dry["buildings"] = ["4"]
        data["buildings"] = data["buildings"][:1]
        self.assertEqual(validate_inventory(campus, dry, data, "gwanak", "a"*64), 1)

    def test_same_count_wrong_sample_rejected(self):
        campus, dry, data = self.inventory_fixture()
        data["samples"] = [[127.002,37.58]]
        with self.assertRaises(ValueError):
            validate_inventory(campus, dry, data, "yeongeon", "a"*64)

    def test_changed_map_hash_rejected(self):
        campus, dry, data = self.inventory_fixture()
        with self.assertRaises(ValueError):
            validate_inventory(campus, dry, data, "yeongeon", "b"*64)

    def test_missing_fresh_hash_rejected(self):
        campus, dry, data = self.inventory_fixture()
        del data["campus_sha256"]
        with self.assertRaises(ValueError):
            validate_inventory(campus, dry, data, "yeongeon", "a"*64)

if __name__ == "__main__":
    unittest.main()
