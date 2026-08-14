import { useInfiniteQuery, useQuery, useQueryClient } from '@tanstack/react-query';
import api from './api';

// Fetch paginated questions (either search or feed)
export const useQuestions = (searchQuery = '', filter = 'newest') => {
  return useInfiniteQuery({
    queryKey: ['questions', searchQuery, filter],
    queryFn: async ({ pageParam = 1 }) => {
      let endpoint = `/questions?page=${pageParam}&limit=10&filter=${filter}`;
      if (searchQuery) {
        endpoint += `&q=${encodeURIComponent(searchQuery)}`;
      }
      
      const response = await api.get(endpoint);
      return response.data;
    },
    getNextPageParam: (lastPage) => {
      if (lastPage.pagination && lastPage.pagination.hasMore) {
        return lastPage.pagination.page + 1;
      }
      return undefined;
    },
    initialPageParam: 1,
  });
};

export const useMixedFeed = () => {
  return useInfiniteQuery({
    queryKey: ['mixedFeed'],
    queryFn: async ({ pageParam = 1 }) => {
      const response = await api.get(`/recommendations/feed?page=${pageParam}&limit=10`);
      return response.data;
    },
    getNextPageParam: (lastPage) => {
      if (lastPage.pagination && lastPage.pagination.hasMore) {
        return lastPage.pagination.page + 1;
      }
      return undefined;
    },
    initialPageParam: 1,
  });
};
// Fetch a single question detail
export const useQuestionDetail = (id) => {
  const queryClient = useQueryClient();

  return useQuery({
    queryKey: ['question', id],
    queryFn: async () => {
      const [qRes, aRes] = await Promise.all([
        api.get(`/questions/${id}`),
        api.get(`/answers/question/${id}`)
      ]);
      
      return {
        question: qRes.data.question,
        answers: aRes.data.answers
      };
    },
    enabled: !!id,
    staleTime: 0,
    placeholderData: () => {
      // Search all cached 'questions' queries for this question
      const queries = queryClient.getQueriesData({ queryKey: ['questions'] });
      
      for (const [, data] of queries) {
        if (data?.pages) {
          for (const page of data.pages) {
            const question = page.questions?.find(q => q.id === id);
            if (question) {
              return {
                question: {
                  ...question,
                  comments: [] // Feed doesn't have comments, will update when fetch completes
                },
                answers: [] // Will update when fetch completes
              };
            }
          }
        }
      }
      return undefined;
    },
  });
};

// Fetch user profile
export const useProfile = (id) => {
  return useQuery({
    queryKey: ['profile', id],
    queryFn: async () => {
      const res = await api.get(`/users/${id}`);
      return res.data;
    },
    enabled: !!id,
  });
};

// Fetch bookmarks
export const useBookmarks = (enabled = false) => {
  return useQuery({
    queryKey: ['bookmarks'],
    queryFn: async () => {
      const res = await api.get('/users/bookmarks');
      return res.data.bookmarks;
    },
    enabled: enabled,
  });
};

// Fetch leaderboard
export const useLeaderboard = () => {
  return useInfiniteQuery({
    queryKey: ['leaderboard'],
    queryFn: async ({ pageParam = 1 }) => {
      const res = await api.get(`/users/leaderboard?page=${pageParam}&limit=50`);
      return res.data;
    },
    getNextPageParam: (lastPage, allPages) => {
      if (lastPage.length === 50) return allPages.length + 1;
      return undefined;
    },
    initialPageParam: 1,
  });
};

export const useUsers = (searchQuery = '', page = 1) => {
  return useQuery({
    queryKey: ['users', searchQuery, page],
    queryFn: async () => {
      const { data } = await api.get(`/users?q=${searchQuery}&page=${page}&limit=20`);
      return data; // { users, total, page, totalPages }
    },
    keepPreviousData: true
  });
};

// Fetch articles
export const useArticles = (searchQuery = '', filter = 'foryou') => {
  return useQuery({
    queryKey: ['articles', searchQuery, filter],
    queryFn: async () => {
      let endpoint = `/articles?take=100&filter=${filter}`;
      if (searchQuery) endpoint += `&q=${encodeURIComponent(searchQuery)}`;
      const res = await api.get(endpoint);
      return res.data.articles;
    },
  });
};

export const useCompanyArticles = (searchQuery = '', filter = 'foryou') => {
  return useQuery({
    queryKey: ['companyArticles', searchQuery, filter],
    queryFn: async () => {
      let endpoint = `/articles/company?take=100&filter=${filter}`;
      if (searchQuery) endpoint += `&q=${encodeURIComponent(searchQuery)}`;
      const res = await api.get(endpoint);
      return res.data.articles;
    },
  });
};

// Fetch conversations for chat
export const useConversations = () => {
  return useQuery({
    queryKey: ['conversations'],
    queryFn: async () => {
      const res = await api.get('/conversations');
      return res.data.conversations;
    }
  });
};
