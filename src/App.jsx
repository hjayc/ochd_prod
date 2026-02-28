import React, { useState, useEffect } from 'react';
import './videoGrid.css';
import { Play, Plus, X, Film, Video, ArrowRight, Instagram, Mail, Youtube, Menu, Loader2 } from 'lucide-react';
import { initializeApp } from 'firebase/app';
import { getAuth, signInWithCustomToken, signInAnonymously, onAuthStateChanged } from 'firebase/auth';
import { getFirestore, collection, doc, setDoc, onSnapshot } from 'firebase/firestore';

// Firebase Setup
const firebaseConfig = {
  apiKey: "AIzaSyDlENvE5h9Sb6I8KHGHn2yIeOd4rXfvWqk",
  authDomain: "ochd-portfolio.firebaseapp.com",
  projectId: "ochd-portfolio",
  storageBucket: "ochd-portfolio.firebasestorage.app",
  messagingSenderId: "958543947817",
  appId: "1:958543947817:web:09990a7d7dbf0506739438",
  measurementId: "G-M2HK5GR561"
};
const app = initializeApp(firebaseConfig);
const portfolioAppId = 'ochd-portfolio-live';
const auth = getAuth(app);
const db = getFirestore(app);

// --- Utility Functions ---
const getYouTubeId = (url) => {
  try {
    // Handle youtu.be short links
    if (url.includes('youtu.be/')) {
      const match = url.match(/youtu\.be\/([a-zA-Z0-9_-]{11})/);
      if (match && match[1]) return match[1];
    }
    
    // Handle youtube.com/watch?v= links
    if (url.includes('youtube.com')) {
      const match = url.match(/[?&]v=([a-zA-Z0-9_-]{11})/);
      if (match && match[1]) return match[1];
    }
    
    // Handle youtube.com/embed/ links
    if (url.includes('/embed/')) {
      const match = url.match(/\/embed\/([a-zA-Z0-9_-]{11})/);
      if (match && match[1]) return match[1];
    }
    
    // Fallback to broad regex
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
    const match = url.match(regExp);
    if (match && match[2] && match[2].length === 11) return match[2];
    
    return null;
  } catch (e) {
    console.error('Error parsing YouTube URL:', e);
    return null;
  }
};

export default function App() {
  const [videos, setVideos] = useState([]);
  const [activeFilter, setActiveFilter] = useState('all');
  const [selectedVideo, setSelectedVideo] = useState(null);
  const [isAddingVideo, setIsAddingVideo] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  // 1. Initialize Auth
  useEffect(() => {
    const initAuth = async () => {
      try {
        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
          await signInWithCustomToken(auth, __initial_auth_token);
        } else {
          await signInAnonymously(auth);
        }
      } catch (error) {
        console.error("Auth Error:", error);
      }
    };
    initAuth();

    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
    });

    return () => unsubscribe();
  }, []);

  // 2. Fetch Public Videos from Firestore
  useEffect(() => {
    if (!user) return;

    const videosRef = collection(db, 'videos');
    
    const unsubscribe = onSnapshot(videosRef, (snapshot) => {
      const fetchedVideos = snapshot.docs.map(doc => {
        const data = doc.data();
        console.log('Video from Firestore:', { id: doc.id, ...data });
        return {
          id: doc.id,
          ...data
        };
      });
      
      // Sort newest first in memory
      fetchedVideos.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      
      console.log('All fetched videos:', fetchedVideos);
      setVideos(fetchedVideos);
      setIsLoading(false);
    }, (error) => {
      console.error("Firestore Error:", error);
      setIsLoading(false);
    });

    return () => unsubscribe();
  }, [user]);

  // Filtered videos based on the active tab
  const filteredVideos = videos.filter(v => activeFilter === 'all' || v.type === activeFilter);

  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-50 font-sans selection:bg-white selection:text-black flex flex-col">
      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-40 bg-neutral-950/80 backdrop-blur-md border-b border-neutral-800">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="text-2xl font-bold tracking-tighter flex items-center gap-2">
            <div className="w-8 h-8 bg-white text-black flex items-center justify-center rounded-sm">
              <Film size={18} />
            </div>
            ochd<span className="text-neutral-500">.</span>
          </div>
          
          {/* Desktop Nav */}
          <div className="hidden md:flex items-center gap-8">
            <button onClick={() => setActiveFilter('all')} className={`text-sm font-medium transition-colors ${activeFilter === 'all' ? 'text-amber-400' : 'text-neutral-500 hover:text-amber-300'}`}>All Work</button>
            <button onClick={() => setActiveFilter('client')} className={`text-sm font-medium transition-colors ${activeFilter === 'client' ? 'text-amber-400' : 'text-neutral-500 hover:text-amber-300'}`}>Client Works</button>
            <button onClick={() => setActiveFilter('personal')} className={`text-sm font-medium transition-colors ${activeFilter === 'personal' ? 'text-amber-400' : 'text-neutral-500 hover:text-amber-300'}`}>Personal Works</button>
            <button 
              onClick={() => setIsAddingVideo(true)}
              className="ml-4 px-4 py-2 bg-amber-400 text-neutral-950 text-sm font-semibold rounded hover:bg-amber-300 transition-colors flex items-center gap-2"
            >
              <Plus size={16} /> Add Video
            </button>
          </div>

          {/* Mobile Menu Toggle */}
          <button className="md:hidden text-neutral-300" onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}>
            {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>

        {/* Mobile Nav */}
        {isMobileMenuOpen && (
          <div className="md:hidden bg-neutral-900 border-b border-neutral-800 px-6 py-4 flex flex-col gap-4">
             <button onClick={() => { setActiveFilter('all'); setIsMobileMenuOpen(false); }} className={`text-left text-sm font-medium ${activeFilter === 'all' ? 'text-amber-400' : 'text-neutral-400'}`}>All Work</button>
            <button onClick={() => { setActiveFilter('client'); setIsMobileMenuOpen(false); }} className={`text-left text-sm font-medium ${activeFilter === 'client' ? 'text-amber-400' : 'text-neutral-400'}`}>Client Works</button>
            <button onClick={() => { setActiveFilter('personal'); setIsMobileMenuOpen(false); }} className={`text-left text-sm font-medium ${activeFilter === 'personal' ? 'text-amber-400' : 'text-neutral-400'}`}>Personal Works</button>
            <button onClick={() => { setIsAddingVideo(true); setIsMobileMenuOpen(false); }} className="px-4 py-2 bg-amber-400 text-neutral-950 text-sm font-semibold rounded flex items-center gap-2 w-fit mt-2">
              <Plus size={16} /> Post New Video
            </button>
          </div>
        )}
      </nav>

      {/* Hero Section */}
      <header className="relative pt-40 pb-24 px-6 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-neutral-900 to-black -z-10" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_var(--tw-gradient-stops))] from-white/5 via-transparent to-transparent -z-10" />
        
        <div className="max-w-7xl mx-auto flex flex-col items-center text-center">
          <span className="px-3 py-1 rounded-full border border-amber-500/30 bg-amber-500/10 text-xs font-medium text-amber-400 mb-6 uppercase tracking-widest flex items-center gap-2">
            <Video size={14} /> Video Production Studio
          </span>
          <h1 className="text-5xl md:text-7xl lg:text-8xl font-bold tracking-tighter mb-6 leading-[1.1]">
            We craft stories that <br className="hidden md:block" /> <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-300 via-amber-400 to-yellow-500">move people.</span>
          </h1>
          <p className="text-lg md:text-xl text-neutral-400 max-w-2xl mb-10 font-light">
            Welcome to the ochd. portfolio. We are a passionate group of filmmakers specializing in high-end client commercials and deeply personal cinematic projects.
          </p>
          <div className="flex items-center gap-4">
            <a href="#portfolio" className="px-8 py-4 bg-amber-400 text-neutral-950 font-semibold rounded hover:bg-amber-300 transition-all flex items-center gap-2">
              View Our Work <ArrowRight size={18} />
            </a>
          </div>
        </div>
      </header>

      {/* Portfolio Section */}
      <main id="portfolio" className="flex-grow max-w-7xl mx-auto px-6 py-20 w-full">
        <div className="flex flex-col md:flex-row justify-between items-end mb-12 gap-6 border-b border-amber-500/20 pb-6">
          <div>
            <h2 className="text-3xl font-bold tracking-tight mb-2 text-transparent bg-clip-text bg-gradient-to-r from-white to-amber-300">Selected Works</h2>
            <p className="text-amber-200/60">Explore our latest client campaigns and personal visual journals.</p>
          </div>
          
          <div className="flex bg-neutral-900 rounded-lg p-1 border border-neutral-800">
            <button 
              onClick={() => setActiveFilter('all')}
              className={`px-6 py-2 rounded-md text-sm font-medium transition-all ${activeFilter === 'all' ? 'bg-amber-400 text-neutral-950 font-semibold shadow' : 'text-neutral-400 hover:text-amber-400'}`}
            >
              Everything
            </button>
            <button 
              onClick={() => setActiveFilter('client')}
              className={`px-6 py-2 rounded-md text-sm font-medium transition-all ${activeFilter === 'client' ? 'bg-amber-400 text-neutral-950 font-semibold shadow' : 'text-neutral-400 hover:text-amber-400'}`}
            >
              Client
            </button>
            <button 
              onClick={() => setActiveFilter('personal')}
              className={`px-6 py-2 rounded-md text-sm font-medium transition-all ${activeFilter === 'personal' ? 'bg-amber-400 text-neutral-950 font-semibold shadow' : 'text-neutral-400 hover:text-amber-400'}`}
            >
              Personal
            </button>
          </div>
        </div>

        {/* Video Grid */}
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-32 text-neutral-500">
            <Loader2 className="w-8 h-8 animate-spin mb-4 text-neutral-400" />
            <p>Loading portfolio...</p>
          </div>
        ) : filteredVideos.length === 0 ? (
          <div className="text-center py-32 bg-neutral-900/50 rounded-2xl border border-neutral-800 border-dashed">
            <Film className="mx-auto h-12 w-12 text-neutral-600 mb-4" />
            <h3 className="text-xl font-medium text-neutral-300">No videos found</h3>
            <p className="text-neutral-500 mt-2 mb-6">Start building your portfolio by adding a YouTube link.</p>
            <button onClick={() => setIsAddingVideo(true)} className="px-6 py-3 bg-amber-400 text-neutral-950 font-medium rounded-md hover:bg-amber-300 transition">
              Add Your First Video
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-8">
            {filteredVideos.map((video) => (
              <div 
                key={video.id} 
                className="group cursor-pointer flex flex-col gap-4"
                onClick={() => setSelectedVideo(video)}
              >
                <div className="video-card group">
                  {/* High quality thumbnail with overlay */}
                  <img
                    src={`https://img.youtube.com/vi/${video.youtubeId}/maxresdefault.jpg`}
                    alt={video.title}
                    className="video-thumb"
                    onError={(e) => { e.target.src = `https://img.youtube.com/vi/${video.youtubeId}/hqdefault.jpg`; }}
                  />
                  <div className="video-overlay group-hover:bg-gradient-to-t group-hover:from-amber-900/40">
                    <div className="play-icon-wrapper">
                      <Play className="text-white ml-1" size={24} fill="currentColor" />
                    </div>
                  </div>
                  <div className="type-badge">
                    {video.type}
                  </div>
                </div>
                <div>
                  <h3 className="text-xl font-semibold group-hover:text-amber-300 transition-colors text-neutral-100">{video.title}</h3>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-amber-500/20 bg-black py-12 px-6">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="text-xl font-bold tracking-tighter flex items-center gap-2">
            ochd<span className="text-amber-400">.</span>
          </div>
          <p className="text-amber-200/50 text-sm">© {new Date().getFullYear()} ochd. video production. All rights reserved.</p>
          <div className="flex items-center gap-4 text-amber-400/70 hover:text-amber-300 transition-colors">
            <a href="#" className="hover:text-amber-300 transition-colors"><Instagram size={20} /></a>
            <a href="#" className="hover:text-amber-300 transition-colors"><Youtube size={20} /></a>
            <a href="#" className="hover:text-amber-300 transition-colors"><Mail size={20} /></a>
          </div>
        </div>
      </footer>

      {/* --- MODALS --- */}

      {/* Video Player Modal */}
      {selectedVideo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/95 backdrop-blur-sm">
          <button 
            onClick={() => setSelectedVideo(null)}
            className="absolute top-6 right-6 p-2 bg-neutral-900 rounded-full text-neutral-400 hover:text-white hover:bg-neutral-800 transition-all z-50"
          >
            <X size={24} />
          </button>
          
          <div className="w-full max-w-6xl aspect-video bg-black rounded-lg overflow-hidden shadow-2xl relative">
            {selectedVideo.youtubeId ? (
              <div className="w-full h-full">
                <iframe 
                  width="100%"
                  height="100%"
                  src={`https://www.youtube.com/embed/${selectedVideo.youtubeId}?autoplay=1&rel=0&modestbranding=1&fs=1`}
                  title={selectedVideo.title}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                  allowFullScreen
                  frameBorder="0"
                />
              </div>
            ) : (
              <div className="absolute inset-0 flex items-center justify-center text-white text-lg">
                Error: No YouTube ID found for this video
              </div>
            )}
          </div>
          <div className="mt-4 text-white text-sm">
            <p>Video ID: {selectedVideo.youtubeId}</p>
            <p>Title: {selectedVideo.title}</p>
          </div>
        </div>
      )}

      {/* Add Video Modal (Admin feature) */}
      {isAddingVideo && (
        <AddVideoModal 
          onClose={() => setIsAddingVideo(false)} 
          onAdd={async (newVideoData) => {
            if (!user) {
              console.error('User not authenticated');
              return;
            }
            try {
              const videosRef = collection(db, 'videos');
              const newDocRef = doc(videosRef);
              console.log('Saving video to Firestore:', newVideoData);
              await setDoc(newDocRef, {
                ...newVideoData,
                createdAt: Date.now(),
                createdBy: user.uid
              });
              console.log('Video saved successfully with ID:', newDocRef.id);
              setIsAddingVideo(false);
            } catch (error) {
              console.error("Error adding to Firestore:", error);
              throw error;
            }
          }} 
        />
      )}
    </div>
  );
}

// Sub-component for adding videos
function AddVideoModal({ onClose, onAdd }) {
  const [url, setUrl] = useState('');
  const [title, setTitle] = useState('');
  const [type, setType] = useState('client');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const youtubeId = getYouTubeId(url);
    console.log('YouTube URL Input:', url);
    console.log('Extracted YouTube ID:', youtubeId);
    
    if (!youtubeId) {
      setError('Invalid YouTube URL. Please use a valid standard or share link.');
      return;
    }

    if (!title.trim()) {
      setError('Please provide a title for the video.');
      return;
    }

    setIsSubmitting(true);
    const newVideo = {
      title,
      type,
      youtubeId
    };
    
    console.log('Video data to be saved:', newVideo);

    try {
      await onAdd(newVideo);
    } catch (err) {
      console.error('Video upload error details:', err);
      setError(`Failed to save video: ${err.message || 'Unknown error'}`);
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
      <div className="bg-neutral-900 border border-neutral-800 p-8 rounded-2xl w-full max-w-md shadow-2xl relative">
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 text-neutral-500 hover:text-white transition-colors"
        >
          <X size={20} />
        </button>
        
        <h3 className="text-2xl font-bold mb-6 flex items-center gap-2">
          <Youtube className="text-red-500" /> Post New Video
        </h3>
        
        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          <div>
            <label className="block text-sm font-medium text-neutral-400 mb-1">YouTube URL</label>
            <input 
              type="text" 
              placeholder="https://youtu.be/..." 
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              className="w-full bg-neutral-950 border border-neutral-800 rounded-lg px-4 py-3 text-white placeholder-neutral-600 focus:outline-none focus:border-amber-400 transition-colors"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-neutral-400 mb-1">Video Title</label>
            <input 
              type="text" 
              placeholder="e.g. Summer Campaign 2026" 
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full bg-neutral-950 border border-neutral-800 rounded-lg px-4 py-3 text-white placeholder-neutral-600 focus:outline-none focus:border-amber-400 transition-colors"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-neutral-400 mb-1">Category</label>
            <div className="flex bg-neutral-950 border border-neutral-800 rounded-lg overflow-hidden p-1">
              <button 
                type="button"
                onClick={() => setType('client')}
                className={`flex-1 py-2 text-sm font-medium rounded-md transition-colors ${type === 'client' ? 'bg-amber-400 text-neutral-950 font-semibold' : 'text-neutral-500 hover:text-amber-400'}`}
              >
                Client Work
              </button>
              <button 
                type="button"
                onClick={() => setType('personal')}
                className={`flex-1 py-2 text-sm font-medium rounded-md transition-colors ${type === 'personal' ? 'bg-amber-400 text-neutral-950 font-semibold' : 'text-neutral-500 hover:text-amber-400'}`}
              >
                Personal Project
              </button>
            </div>
          </div>

          {error && <p className="text-red-400 text-sm">{error}</p>}

          <button 
            type="submit" 
            disabled={isSubmitting}
            className="w-full bg-amber-400 text-neutral-950 font-bold py-3 rounded-lg hover:bg-amber-300 transition-colors mt-2 flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {isSubmitting ? <Loader2 size={18} className="animate-spin" /> : <Plus size={18} />} 
            {isSubmitting ? 'Adding...' : 'Add to Portfolio'}
          </button>
        </form>
      </div>
    </div>
  );
}