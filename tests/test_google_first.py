import unittest
from fastapi.testclient import TestClient
import app

class GoogleFirstTests(unittest.TestCase):
    def test_new_home_and_legacy(self):
        client=TestClient(app.app)
        self.assertIn('/assets/google-first.mjs',client.get('/').text)
        self.assertEqual(client.get('/legacy').status_code,200)
        code=client.get('/assets/google-first.mjs').text
        for value in ('widget.places','request.place=id','gmp-place-nearby-search-request','/api/google-usage/reserve','gmp-requesterror'):
            self.assertIn(value,code)
        self.assertNotIn('/api/places?',code)
        self.assertNotIn('uniqueNearbyMatch',code)
