import { useState, useEffect, useCallback } from 'react';
import { useAuth, axiosInstance } from '../contexts/AuthContext';

/**
 * Custom hook for fetching and managing anomalies data, statistics,
 * and reference lists, including filters, pagination, and sorting.
 */
const useAnomaliesData = () => {
  const { authReady, isAuthenticated } = useAuth();

  // States for data
  const [anomalies, setAnomalies] = useState([]);
  const [stats, setStats] = useState({});
  const [loading, setLoading] = useState(false);

  // States for filters and pagination
  const [filters, setFilters] = useState({
    type: '',
    statut: '',
    priorite: '',
    mission_id: '',
    date_debut: '',
    date_fin: ''
  });
  const [currentPage, setCurrentPage] = useState(1);
  const [perPage] = useState(20); // Fixed perPage value
  const [totalPages, setTotalPages] = useState(0);
  const [total, setTotal] = useState(0);
  const [sortBy, setSortBy] = useState('dateDetection');
  const [sortOrder, setSortOrder] = useState('desc');

  // States for reference lists (dropdown options)
  const [typesList, setTypesList] = useState([]);
  const [statutsList, setStatutsList] = useState([]);
  const [prioritesList, setPrioritesList] = useState([]);

  // Memoized callback functions for API calls to prevent unnecessary re-renders
  const loadAnomalies = useCallback(async () => {
    if (!authReady || !isAuthenticated) {
      console.log("Auth not ready or not authenticated, skipping anomaly load.");
      return;
    }
    setLoading(true);
    try {
      const params = {
        page: currentPage,
        per_page: perPage,
        sort_by: sortBy,
        sort_order: sortOrder,
        type: filters.type || undefined,
        statut: filters.statut || undefined,
        priorite: filters.priorite || undefined,
        mission_id: filters.mission_id || undefined,
        date_debut: filters.date_debut || undefined,
        date_fin: filters.date_fin || undefined,
      };
      const response = await axiosInstance.get('/anomalies/gestion/', { params });

      setAnomalies(response.data.anomalies || []);
      setTotal(response.data.total || 0);
      setTotalPages(response.data.total_pages || 0);
    } catch (error) {
      console.error('Erreur lors du chargement des anomalies:', error.response?.data || error.message);
    } finally {
      setLoading(false);
    }
  }, [authReady, isAuthenticated, currentPage, perPage, sortBy, sortOrder, filters]);

  const loadStats = useCallback(async () => {
    if (!authReady || !isAuthenticated) return;
    try {
      const response = await axiosInstance.get('/anomalies/gestion/stats');
      const backendStats = response.data;
      console.log('Backend stats response:', backendStats); // Log the raw response from backend

      const transformedStats = {
        total_anomalies: backendStats.total_anomalies || 0,
        nouvelles: backendStats.par_statut?.NOUVELLE || 0,
        vues: backendStats.par_statut?.VUE || 0,
        en_cours: backendStats.par_statut?.EN_COURS || 0,
        resolues: backendStats.par_statut?.RESOLUE || 0,
        ignorees: backendStats.par_statut?.IGNOREE || 0,
        par_type: backendStats.par_type || {},
        par_priorite: backendStats.par_priorite || {},
        recentes_non_resolues: backendStats.recentes_non_resolues || 0,
        critiques_non_resolues: backendStats.critiques_non_resolues || 0,
      };
      setStats(transformedStats);
      console.log('Transformed stats state:', transformedStats); // Log the transformed state
    } catch (error) {
      console.error('Erreur lors du chargement des statistiques:', error.response?.data || error.message);
    }
  }, [authReady, isAuthenticated]);

  const loadReferenceLists = useCallback(async () => {
    if (!authReady || !isAuthenticated) return;
    try {
      const [typesRes, statutsRes, prioritesRes] = await Promise.all([
        axiosInstance.get('/anomalies/gestion/types/list'),
        axiosInstance.get('/anomalies/gestion/statuts/list'),
        axiosInstance.get('/anomalies/gestion/priorites/list'),
      ]);
      setTypesList(typesRes.data.types || []);
      setStatutsList(statutsRes.data.statuts || []);
      setPrioritesList(prioritesRes.data.priorites || []);
    } catch (error) {
      console.error('Erreur lors du chargement des listes de référence:', error.response?.data || error.message);
    }
  }, [authReady, isAuthenticated]);

  // Effect hook to trigger data loading when dependencies change
  useEffect(() => {
    if (authReady) {
      loadAnomalies();
      loadStats();
      loadReferenceLists();
    }
  }, [authReady, loadAnomalies, loadStats, loadReferenceLists]);

  const handleFilterChange = useCallback((key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }));
    setCurrentPage(1); // Reset to first page on filter change
  }, []);

  const handleSort = useCallback((field) => {
    setSortBy(prevSortBy => {
      if (prevSortBy === field) {
        setSortOrder(prevSortOrder => (prevSortOrder === 'asc' ? 'desc' : 'asc'));
      } else {
        setSortOrder('desc');
      }
      return field;
    });
  }, []);

  const refreshData = useCallback(() => {
    loadAnomalies();
    loadStats();
  }, [loadAnomalies, loadStats]);

  return {
    anomalies,
    stats,
    loading,
    filters,
    handleFilterChange,
    currentPage,
    setCurrentPage,
    perPage,
    totalPages,
    total,
    sortBy,
    sortOrder,
    handleSort,
    typesList,
    statutsList,
    prioritesList,
    refreshData,
  };
};

export default useAnomaliesData;