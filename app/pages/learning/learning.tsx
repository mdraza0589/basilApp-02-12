import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Dimensions,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { VideoView, useVideoPlayer } from 'expo-video';
import YoutubePlayer from 'react-native-youtube-iframe';
import Theme from '@/constants/theme';
import api from '@/services/_api';

const { width } = Dimensions.get('window');

//
// ✅ Helper to extract YouTube video ID from many URL formats
//
const getYoutubeId = (url?: string | null): string | null => {
  if (!url) return null;

  // Covers: watch?v=, youtu.be/, shorts/, embed/, v/, &v=
  const regExp =
    /^.*(?:youtu\.be\/|v\/|shorts\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;

  const match = url.match(regExp);
  if (match && match[1] && match[1].length >= 6) {
    return match[1];
  }

  return null;
};

//
// ✅ Wrapper component for non-YouTube videos using expo-video
//
const AppVideo = ({ uri }: { uri: string }) => {
  const player = useVideoPlayer(uri);
  return (
    <VideoView
      player={player}
      style={{ width: '100%', height: 180, borderRadius: 12 }}
      nativeControls
      contentFit="cover"
    />
  );
};

type LearningItem = {
  id: number;
  title: string;
  type: 'blog' | 'video';
  description?: string;
  image_file?: string;
  video_file?: string;
  video_url?: string;
  created_at?: string;
};

export default function Learning() {
  const router = useRouter();
  const [blogs, setBlogs] = useState<LearningItem[]>([]);
  const [videos, setVideos] = useState<LearningItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchLearnings = async () => {
      try {
        const response = await api.get('/learning');
        const data: LearningItem[] = response.data.data || [];

        setBlogs(data.filter(item => item.type === 'blog').slice(0, 5));
        setVideos(data.filter(item => item.type === 'video').slice(0, 5));
      } catch (err: any) {
        console.error('Failed to fetch learnings:', err.response?.data || err.message);
        Alert.alert(
          'Error',
          err.response?.data?.message || 'Failed to fetch learnings. Please login again.'
        );
      } finally {
        setLoading(false);
      }
    };

    fetchLearnings();
  }, []);

  const renderVideoCard = useCallback(
    (item: LearningItem) => {
      if (!item.video_file && !item.video_url) return null;

      const youtubeId = getYoutubeId(item.video_url || null);
      console.log('LEARNING SCREEN -> url:', item.video_url, 'id:', youtubeId);

      return (
        <TouchableOpacity
          key={item.id}
          style={styles.videoCard}
          onPress={() =>
            router.push({
              pathname: '/pages/learning/videoDetails',
              params: { id: String(item.id) },
            })
          }
        >
          {youtubeId ? (
            <YoutubePlayer
              height={180}
              width={width * 0.9}
              videoId={youtubeId}
              play={false}
              initialPlayerParams={{
                controls: true,
                modestbranding: true,
              }}
            />
          ) : item.video_file ? (
            <AppVideo uri={item.video_file} />
          ) : null}

          <Text style={styles.videoTitle}>{item.title}</Text>
          <Text style={styles.itemDate}>{item.created_at?.split('T')[0] || ''}</Text>
        </TouchableOpacity>
      );
    },
    [router]
  );

  const renderBlogCard = useCallback(
    (item: LearningItem) => {
      if (!item.image_file) return null;

      return (
        <TouchableOpacity
          key={item.id}
          style={styles.blogCard}
          onPress={() =>
            router.push({
              pathname: '/pages/learning/blogPostDetails',
              params: { id: String(item.id) },
            })
          }
        >
          <Image
            source={{ uri: `https://basilstar.com/${item.image_file}` }}
            style={styles.blogImage}
          />
          <Text style={styles.blogTitle}>{item.title}</Text>
          <Text style={styles.itemDate}>{item.created_at?.split('T')[0] || ''}</Text>
        </TouchableOpacity>
      );
    },
    [router]
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>

      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={20} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.pageTitle}>Learning</Text>
        <View></View>
      </View>

      {videos.length > 0 && (
        <>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Videos</Text>
            <TouchableOpacity
              onPress={() => router.push('/pages/learning/videoDetails')}
            >
              <Text style={styles.viewAll}>View All</Text>
            </TouchableOpacity>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {videos.map(renderVideoCard)}
          </ScrollView>
        </>
      )}

      {blogs.length > 0 && (
        <>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Blogs</Text>
            <TouchableOpacity
              onPress={() => router.push('/pages/learning/blogDetails')}
            >
              <Text style={styles.viewAll}>View All</Text>
            </TouchableOpacity>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {blogs.map(renderBlogCard)}
          </ScrollView>
        </>
      )}

      <View style={{ height: 50 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
    backgroundColor: Theme.Colors.light.background || '#fffbf5',
    paddingTop: 40,
  },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  backButton: {
    marginBottom: 16,
    backgroundColor: '#123530',
    padding: 6,
    borderRadius: 8,
    width: 35,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pageTitle: { fontSize: 22, fontWeight: '700', color: '#123530', marginBottom: 20 },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: { fontSize: 18, fontWeight: '700', color: '#123530', marginBottom: 12 },
  viewAll: { fontSize: 14, fontWeight: '600', color: '#1E90FF' },
  videoCard: {
    marginRight: 16,
    width: width * 0.9,
    borderRadius: 12,
    overflow: 'hidden',
    marginBottom: 20,
  },
  videoTitle: { fontSize: 14, fontWeight: '600', padding: 8, color: '#333' },
  blogCard: {
    marginRight: 16,
    width: width * 0.9,
    borderRadius: 12,
    overflow: 'hidden',
  },
  blogImage: { width: '100%', height: 190, resizeMode: 'cover', borderRadius: 12 },
  blogTitle: { fontSize: 14, fontWeight: '600', padding: 8, color: '#333' },
  itemDate: { fontSize: 12, color: '#555', paddingHorizontal: 8, marginBottom: 8 },
});
