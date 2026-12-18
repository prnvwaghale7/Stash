from unittest import TestCase
from unittest.mock import patch
from preview import preview,video_id

class PreviewTests(TestCase):
    def test_video_urls(self):
        key='aBcDeF_-123'
        for path in ['youtu.be/','www.youtube.com/watch?v=', 'youtube.com/shorts/', 'm.youtube.com/live/']:
            self.assertEqual(video_id('https://'+path+key),key)
        self.assertIsNone(video_id('https://other.example/watch?v='+key))

    @patch('preview.fetch')
    def test_thumbnail_survives_missing_title(self,fetch):
        fetch.side_effect=[('img','image/jpeg',b'image'),ValueError()]
        self.assertTrue(preview('https://youtu.be/aBcDeF_-123')['cover'])
        self.assertEqual(fetch.call_args_list[0].args[0],'https://i.ytimg.com/vi/aBcDeF_-123/hqdefault.jpg')

    @patch('preview.fetch')
    def test_second_candidate(self,fetch):
        fetch.side_effect=[('https://site.example/', 'text/html',b'<meta property="og:image" content="/bad"><meta name="twitter:image" content="/ok">'),OSError(),('img','image/png',b'a'*600000)]
        self.assertTrue(preview('https://site.example/')['cover'])
        self.assertEqual(fetch.call_args.args[0],'https://site.example/ok')
