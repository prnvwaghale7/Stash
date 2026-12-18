import unittest
from urllib.parse import parse_qs, urlsplit
from app import app

class ShareTests(unittest.TestCase):
    def test_manifest(self):
        with app.test_client() as client:
            with client.get('/static/manifest.webmanifest') as manifest:
                self.assertIn(b'"share_target"',manifest.data)
            with client.get('/sw.js') as script:
                self.assertEqual(script.status_code,200)
    def test_share(self):
        with app.test_client() as client:
            text='Check it out https://youtu.be/Abc_defGh12?t=42&test=one'
            r=client.post('/share',data={'text':text},content_type='multipart/form-data')
            self.assertEqual(r.status_code,303)
            self.assertEqual(parse_qs(urlsplit(r.location).fragment)['text'],[text])
            self.assertEqual(client.get('/api/library').status_code,401)
            self.assertEqual(client.post('/api/links',data={'text':text}).status_code,403)
