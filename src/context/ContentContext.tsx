import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import type { SiteContent, Profile, Experience, Project, Skills, GitHubConfig, Photo } from '../types';
import { api } from '../services/api';

// Import default data for fallback
import defaultProfile from '../data/profile.json';
import defaultExperience from '../data/experience.json';
import defaultProjects from '../data/projects.json';
import defaultSkills from '../data/skills.json';
import defaultGitHubConfig from '../data/github-config.json';
import defaultPhotos from '../data/photos.json';

const STORAGE_KEY = 'personal-website-content';

// Helper to strip base64 image data before saving to localStorage (to avoid quota issues)
const prepareForStorage = (content: SiteContent): SiteContent => {
  return {
    ...content,
    projects: content.projects.map((p) => ({
      ...p,
      // Only keep image if it's a URL, not base64 data
      image: p.image?.startsWith('data:') ? '' : p.image,
    })),
    // Photos use URLs from API, so they're fine
  };
};

// Safe localStorage save that handles quota errors
const safeLocalStorageSave = (key: string, data: SiteContent): void => {
  try {
    const prepared = prepareForStorage(data);
    localStorage.setItem(key, JSON.stringify(prepared));
  } catch (e) {
    console.warn('Failed to save to localStorage (quota exceeded), clearing cache:', e);
    // Clear the cache and try again with minimal data
    try {
      localStorage.removeItem(key);
    } catch {
      // Ignore if we can't even clear
    }
  }
};

interface ContentContextType {
  content: SiteContent;
  loading: boolean;
  error: string | null;
  updateProfile: (profile: Profile) => Promise<void>;
  updateExperience: (experience: Experience[]) => Promise<void>;
  updateProjects: (projects: Project[]) => Promise<void>;
  updateSkills: (skills: Skills) => Promise<void>;
  updateGitHubConfig: (config: GitHubConfig) => Promise<void>;
  updatePhotos: (photos: Photo[]) => Promise<void>;
  resetToDefaults: () => void;
  exportContent: () => void;
  refetch: () => Promise<void>;
}

const ContentContext = createContext<ContentContextType | null>(null);

const getDefaultContent = (): SiteContent => ({
  profile: defaultProfile as Profile,
  experience: defaultExperience as Experience[],
  projects: defaultProjects as Project[],
  skills: defaultSkills as Skills,
  githubConfig: defaultGitHubConfig as GitHubConfig,
  photos: defaultPhotos as Photo[],
});

const getCachedContent = (): SiteContent | null => {
  if (typeof window === 'undefined') return null;

  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored) {
    try {
      const parsed = JSON.parse(stored);
      // Ensure githubConfig exists (for backwards compatibility)
      if (!parsed.githubConfig) {
        parsed.githubConfig = defaultGitHubConfig;
      }
      // Ensure photos exists (for backwards compatibility)
      if (!parsed.photos) {
        parsed.photos = defaultPhotos;
      }
      return parsed;
    } catch {
      // If parsing fails, return null
    }
  }
  return null;
};

export function ContentProvider({ children }: { children: ReactNode }) {
  // Initialize with cached content or defaults
  const [content, setContent] = useState<SiteContent>(() => getCachedContent() || getDefaultContent());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch content from API
  const fetchContent = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const data = await api.getContent();
      // Only update if we got valid data with a profile
      if (data && data.profile) {
        // Ensure photos exists (API might not include it yet)
        if (!data.photos) {
          data.photos = [];
        }
        // Preserve the GitHub token from current state (backend doesn't store it for security)
        setContent((prev) => {
          const newContent = {
            ...data,
            githubConfig: { ...data.githubConfig, token: prev.githubConfig?.token },
          };
          // Cache in localStorage for offline support
          safeLocalStorageSave(STORAGE_KEY, newContent);
          return newContent;
        });
      }
    } catch (err) {
      console.warn('Failed to fetch content from API, using cached/default data:', err);
      // Keep using cached or default content
      setError(err instanceof Error ? err.message : 'Failed to load content');
    } finally {
      setLoading(false);
    }
  }, []);

  // Fetch content on mount
  useEffect(() => {
    fetchContent();
  }, [fetchContent]);

  const updateProfile = async (profile: Profile) => {
    try {
      const updated = await api.updateProfile(profile);
      setContent((prev) => {
        const newContent = { ...prev, profile: updated };
        safeLocalStorageSave(STORAGE_KEY, newContent);
        return newContent;
      });
    } catch (err) {
      // Fallback to local update if API fails
      console.warn('API update failed, updating locally:', err);
      setContent((prev) => {
        const newContent = { ...prev, profile };
        safeLocalStorageSave(STORAGE_KEY, newContent);
        return newContent;
      });
      throw err;
    }
  };

  const updateExperience = async (experience: Experience[]) => {
    try {
      const updated = await api.updateExperience(experience);
      setContent((prev) => {
        const newContent = { ...prev, experience: updated };
        safeLocalStorageSave(STORAGE_KEY, newContent);
        return newContent;
      });
    } catch (err) {
      console.warn('API update failed, updating locally:', err);
      setContent((prev) => {
        const newContent = { ...prev, experience };
        safeLocalStorageSave(STORAGE_KEY, newContent);
        return newContent;
      });
      throw err;
    }
  };

  const updateProjects = async (projects: Project[]) => {
    try {
      const updated = await api.updateProjects(projects);
      setContent((prev) => {
        const newContent = { ...prev, projects: updated };
        safeLocalStorageSave(STORAGE_KEY, newContent);
        return newContent;
      });
    } catch (err) {
      console.warn('API update failed, updating locally:', err);
      setContent((prev) => {
        const newContent = { ...prev, projects };
        safeLocalStorageSave(STORAGE_KEY, newContent);
        return newContent;
      });
      throw err;
    }
  };

  const updateSkills = async (skills: Skills) => {
    try {
      const updated = await api.updateSkills(skills);
      setContent((prev) => {
        const newContent = { ...prev, skills: updated };
        safeLocalStorageSave(STORAGE_KEY, newContent);
        return newContent;
      });
    } catch (err) {
      console.warn('API update failed, updating locally:', err);
      setContent((prev) => {
        const newContent = { ...prev, skills };
        safeLocalStorageSave(STORAGE_KEY, newContent);
        return newContent;
      });
      throw err;
    }
  };

  const updateGitHubConfig = async (githubConfig: GitHubConfig) => {
    try {
      const updated = await api.updateGitHubConfig(githubConfig);
      setContent((prev) => {
        // Preserve the token since backend doesn't store it (for security)
        const newContent = { ...prev, githubConfig: { ...updated, token: githubConfig.token } };
        safeLocalStorageSave(STORAGE_KEY, newContent);
        return newContent;
      });
    } catch (err) {
      console.warn('API update failed, updating locally:', err);
      setContent((prev) => {
        const newContent = { ...prev, githubConfig };
        safeLocalStorageSave(STORAGE_KEY, newContent);
        return newContent;
      });
      throw err;
    }
  };

  const updatePhotos = async (photos: Photo[]) => {
    try {
      const updated = await api.updatePhotos(photos);
      setContent((prev) => {
        const newContent = { ...prev, photos: updated };
        safeLocalStorageSave(STORAGE_KEY, newContent);
        return newContent;
      });
    } catch (err) {
      console.warn('API update failed, updating locally:', err);
      setContent((prev) => {
        const newContent = { ...prev, photos };
        safeLocalStorageSave(STORAGE_KEY, newContent);
        return newContent;
      });
      throw err;
    }
  };

  const resetToDefaults = () => {
    const defaults = getDefaultContent();
    setContent(defaults);
    safeLocalStorageSave(STORAGE_KEY, defaults);
  };

  const exportContent = () => {
    const dataStr = JSON.stringify(content, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'site-content.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <ContentContext.Provider
      value={{
        content,
        loading,
        error,
        updateProfile,
        updateExperience,
        updateProjects,
        updateSkills,
        updateGitHubConfig,
        updatePhotos,
        resetToDefaults,
        exportContent,
        refetch: fetchContent,
      }}
    >
      {children}
    </ContentContext.Provider>
  );
}

export function useContent() {
  const context = useContext(ContentContext);
  if (!context) {
    throw new Error('useContent must be used within a ContentProvider');
  }
  return context;
}
