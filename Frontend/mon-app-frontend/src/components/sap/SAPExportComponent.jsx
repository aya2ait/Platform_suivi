import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { 
  Download, 
  FileText, 
  Calendar, 
  Building2, 
  BarChart3, 
  AlertCircle, 
  CheckCircle, 
  Eye, 
  Trash2,
  RefreshCw,
  Filter,
  FileSpreadsheet,
  Clock,
  Euro
} from 'lucide-react';

const SAPExportComponent = () => {
  const { user, axiosInstance, hasPermission } = useAuth();
  
  // État principal
  const [activeTab, setActiveTab] = useState('export');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // États pour l'export
  const [exportData, setExportData] = useState({
    mois: new Date().getMonth() + 1,
    annee: new Date().getFullYear()
  });
  const [validationResult, setValidationResult] = useState(null);
  const [exportResult, setExportResult] = useState(null);

  // États pour les fichiers
  const [exportFiles, setExportFiles] = useState([]);
  const [stats, setStats] = useState([]);
  const [preview, setPreview] = useState(null);

  // États pour l'export personnalisé
  const [customExport, setCustomExport] = useState({
    startMonth: new Date().getMonth() + 1,
    startYear: new Date().getFullYear(),
    endMonth: new Date().getMonth() + 1,
    endYear: new Date().getFullYear()
  });

  // Vérification des permissions
  useEffect(() => {
    if (!hasPermission('sap_export')) {
      setError('Vous n\'avez pas les permissions nécessaires pour accéder aux exports SAP');
    }
  }, [hasPermission]);

  // Reset messages
  const resetMessages = () => {
    setError('');
    setSuccess('');
  };

  // Validation des données avant export
  const validateExportData = async () => {
    resetMessages();
    setLoading(true);
    
    try {
      const response = await axiosInstance.post('/sap-export/validate', exportData);
      setValidationResult(response.data);
      
      if (response.data.is_valid) {
        setSuccess(`Validation réussie: ${response.data.remboursements_count} remboursement(s) trouvé(s)`);
      } else {
        setError('Données invalides pour l\'export');
      }
    } catch (err) {
      setError(err.response?.data?.detail || 'Erreur lors de la validation');
      setValidationResult(null);
    } finally {
      setLoading(false);
    }
  };

  // Export de la direction
  const exportDirection = async () => {
    resetMessages();
    setLoading(true);
    
    try {
      const response = await axiosInstance.post('/sap-export/export-direction', exportData);
      setExportResult(response.data);
      setSuccess(`Export réussi: ${response.data.filename}`);
      
      // Rafraîchir la liste des fichiers
      await loadExportFiles();
    } catch (err) {
      setError(err.response?.data?.detail || 'Erreur lors de l\'export');
    } finally {
      setLoading(false);
    }
  };

  // Charger la liste des fichiers
  const loadExportFiles = async () => {
    try {
      const response = await axiosInstance.get('/sap-export/files');
      setExportFiles(response.data.files);
    } catch (err) {
      console.error('Erreur lors du chargement des fichiers:', err);
    }
  };

  // Charger les statistiques
  const loadStats = async () => {
    try {
      const response = await axiosInstance.get(`/sap-export/stats/${exportData.mois}/${exportData.annee}`);
      setStats(response.data);
    } catch (err) {
      console.error('Erreur lors du chargement des stats:', err);
    }
  };

  // Prévisualisation des données
  const loadPreview = async () => {
    try {
      const response = await axiosInstance.get(`/sap-export/remboursements/${exportData.mois}/${exportData.annee}`);
      setPreview(response.data);
    } catch (err) {
      console.error('Erreur lors du chargement de la prévisualisation:', err);
    }
  };

  // Télécharger un fichier
  const downloadFile = async (filename) => {
    try {
      const response = await axiosInstance.get(`/sap-export/download/${filename}`, {
        responseType: 'blob'
      });
      
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      
      setSuccess(`Fichier ${filename} téléchargé avec succès`);
    } catch (err) {
      setError(err.response?.data?.detail || 'Erreur lors du téléchargement');
    }
  };

  // Export personnalisé
  const exportCustomPeriod = async () => {
    resetMessages();
    setLoading(true);
    
    try {
      const response = await axiosInstance.post('/sap-export/export-custom', null, {
        params: customExport
      });
      
      setSuccess(`Export personnalisé réussi: ${response.data.filename}`);
      await loadExportFiles();
    } catch (err) {
      setError(err.response?.data?.detail || 'Erreur lors de l\'export personnalisé');
    } finally {
      setLoading(false);
    }
  };

  // Nettoyage des fichiers
  const cleanupFiles = async (daysOld = 30) => {
    resetMessages();
    setLoading(true);
    
    try {
      const response = await axiosInstance.delete('/sap-export/cleanup', {
        data: { days_old: daysOld }
      });
      
      setSuccess(response.data.message);
      await loadExportFiles();
    } catch (err) {
      setError(err.response?.data?.detail || 'Erreur lors du nettoyage');
    } finally {
      setLoading(false);
    }
  };

  // Charger les données initiales
  useEffect(() => {
    if (hasPermission('sap_export')) {
      loadExportFiles();
      loadStats();
    }
  }, [hasPermission]);

  // Charger les stats quand la période change
  useEffect(() => {
    if (hasPermission('sap_export')) {
      loadStats();
    }
  }, [exportData.mois, exportData.annee, hasPermission]);

  if (!hasPermission('sap_export')) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-slate-50">
        <div className="text-center p-8 rounded-2xl shadow-xl bg-white border border-slate-100 max-w-md">
          <div className="w-16 h-16 mx-auto mb-4 bg-red-100 rounded-full flex items-center justify-center">
            <AlertCircle className="w-8 h-8 text-red-600" />
          </div>
          <h3 className="text-xl font-semibold mb-2 text-slate-800">Accès Refusé</h3>
          <p className="text-slate-600">Vous n'avez pas les permissions nécessaires pour accéder aux exports SAP.</p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-slate-50">
        <div className="flex flex-col items-center p-8 rounded-2xl shadow-xl bg-white border border-slate-100">
          <div className="animate-spin rounded-full h-12 w-12 border-2 border-slate-200 border-t-blue-600 mb-4"></div>
          <p className="text-lg font-medium text-slate-700">Chargement...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-slate-800 mb-2">Export SAP</h1>
          <p className="text-slate-600">
            Direction: {user?.direction_rel?.nom} • Directeur: {user?.nom} {user?.prenom}
          </p>
        </div>

        {/* Messages */}
        {error && (
          <div className="p-4 bg-red-50 border border-red-200 rounded-xl shadow-sm">
            <div className="flex items-center space-x-3">
              <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0" />
              <span className="text-red-700 font-medium">{error}</span>
              <button 
                onClick={resetMessages} 
                className="ml-auto text-red-500 hover:text-red-700 transition-colors"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path>
                </svg>
              </button>
            </div>
          </div>
        )}

        {success && (
          <div className="p-4 bg-green-50 border border-green-200 rounded-xl shadow-sm">
            <div className="flex items-center space-x-3">
              <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0" />
              <span className="text-green-700 font-medium">{success}</span>
              <button 
                onClick={resetMessages} 
                className="ml-auto text-green-500 hover:text-green-700 transition-colors"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path>
                </svg>
              </button>
            </div>
          </div>
        )}

        {/* Tabs Navigation */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200">
          <div className="border-b border-slate-200">
            <nav className="flex space-x-8 px-6">
              {[
                { id: 'export', label: 'Export Standard', icon: Download },
                { id: 'files', label: 'Fichiers', icon: FileText },
                { id: 'custom', label: 'Export Personnalisé', icon: Calendar }
              ].map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  onClick={() => setActiveTab(id)}
                  className={`py-4 border-b-2 font-medium text-sm flex items-center space-x-2 transition-colors ${
                    activeTab === id
                      ? 'border-blue-500 text-blue-600'
                      : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{label}</span>
                </button>
              ))}
            </nav>
          </div>

          {/* Tab Content */}
          <div className="p-6">
            {activeTab === 'export' && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Formulaire d'export */}
                <div className="lg:col-span-2 space-y-6">
                  <div>
                    <h3 className="text-lg font-semibold text-slate-800 mb-4">Export Mensuel</h3>
                    
                    <div className="grid grid-cols-2 gap-4 mb-6">
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">Mois</label>
                        <select
                          value={exportData.mois}
                          onChange={(e) => setExportData({...exportData, mois: parseInt(e.target.value)})}
                          className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                        >
                          {Array.from({length: 12}, (_, i) => (
                            <option key={i+1} value={i+1}>
                              {new Date(2024, i).toLocaleDateString('fr-FR', { month: 'long' })}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">Année</label>
                        <select
                          value={exportData.annee}
                          onChange={(e) => setExportData({...exportData, annee: parseInt(e.target.value)})}
                          className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                        >
                          {Array.from({length: 5}, (_, i) => {
                            const year = new Date().getFullYear() - 2 + i;
                            return <option key={year} value={year}>{year}</option>;
                          })}
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3 mb-6">
                      <button
                        onClick={validateExportData}
                        disabled={loading}
                        className="flex items-center justify-center space-x-2 py-2.5 px-4 bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200 disabled:opacity-50 transition-colors font-medium"
                      >
                        <CheckCircle className="w-4 h-4" />
                        <span>Valider</span>
                      </button>
                      <button
                        onClick={loadPreview}
                        disabled={loading}
                        className="flex items-center justify-center space-x-2 py-2.5 px-4 bg-slate-100 text-slate-700 rounded-lg hover:bg-slate-200 disabled:opacity-50 transition-colors font-medium"
                      >
                        <Eye className="w-4 h-4" />
                        <span>Aperçu</span>
                      </button>
                    </div>

                    {validationResult && (
                      <div className={`p-4 rounded-lg mb-4 border ${
                        validationResult.is_valid 
                          ? 'bg-green-50 border-green-200' 
                          : 'bg-red-50 border-red-200'
                      }`}>
                        <div className="flex items-center space-x-2 mb-2">
                          {validationResult.is_valid ? (
                            <CheckCircle className="w-5 h-5 text-green-500" />
                          ) : (
                            <AlertCircle className="w-5 h-5 text-red-500" />
                          )}
                          <span className={`font-medium ${
                            validationResult.is_valid ? 'text-green-700' : 'text-red-700'
                          }`}>
                            {validationResult.is_valid ? 'Données valides' : 'Données invalides'}
                          </span>
                        </div>
                        <div className="text-sm space-y-1 text-slate-600">
                          <p>Remboursements: {validationResult.remboursements_count}</p>
                          <p>Montant total: {validationResult.total_amount.toFixed(2)} MAD</p>
                        </div>
                        {validationResult.errors?.length > 0 && (
                          <div className="mt-2">
                            {validationResult.errors.map((error, index) => (
                              <p key={index} className="text-red-600 text-sm">• {error.message}</p>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    <button
                      onClick={exportDirection}
                      disabled={loading || !validationResult?.is_valid}
                      className="w-full flex items-center justify-center space-x-2 py-2.5 px-4 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium"
                    >
                      {loading ? (
                        <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />
                      ) : (
                        <Download className="w-4 h-4" />
                      )}
                      <span>{loading ? 'Export en cours...' : 'Exporter'}</span>
                    </button>
                  </div>
                </div>

                {/* Sidebar avec statistiques et aperçu */}
                <div className="space-y-6">
                  {stats.length > 0 && (
                    <div className="bg-slate-50 rounded-xl p-6 border border-slate-200">
                      <h4 className="text-lg font-semibold text-slate-800 mb-4">Statistiques</h4>
                      {stats.map((stat, index) => (
                        <div key={index} className="space-y-3">
                          <div className="flex items-center justify-between">
                            <span className="text-sm text-slate-600">Remboursements</span>
                            <span className="font-semibold text-slate-800">{stat.nb_remboursements}</span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-sm text-slate-600">Montant total</span>
                            <span className="font-semibold text-emerald-600">{stat.montant_total_mad.toFixed(2)} MAD</span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-sm text-slate-600">Période</span>
                            <span className="font-semibold text-slate-800">{stat.periode}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {preview && (
                    <div className="bg-slate-50 rounded-xl p-6 border border-slate-200">
                      <h4 className="text-lg font-semibold text-slate-800 mb-4">Aperçu des données</h4>
                      <div className="text-sm text-slate-600 mb-3">
                        Affichage de {preview.showing} sur {preview.total_count} remboursements
                      </div>
                      <div className="space-y-2 max-h-64 overflow-y-auto">
                        {preview.preview.map((item, index) => (
                          <div key={index} className="p-3 bg-white rounded-lg border border-slate-200 text-xs">
                            {item.error ? (
                              <span className="text-red-600 font-medium">{item.error}</span>
                            ) : (
                              <div>
                                <div className="font-medium text-slate-800">{item.nom}</div>
                                <div className="text-slate-600">{item.montant} MAD - {item.mission}</div>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {activeTab === 'files' && (
              <div>
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-lg font-semibold text-slate-800">Fichiers d'Export</h3>
                  <div className="flex space-x-2">
                    <button
                      onClick={loadExportFiles}
                      className="flex items-center space-x-2 py-2 px-4 bg-slate-100 text-slate-700 rounded-lg hover:bg-slate-200 transition-colors font-medium"
                    >
                      <RefreshCw className="w-4 h-4" />
                      <span>Actualiser</span>
                    </button>
                    <button
                      onClick={() => cleanupFiles(30)}
                      className="flex items-center space-x-2 py-2 px-4 bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition-colors font-medium"
                    >
                      <Trash2 className="w-4 h-4" />
                      <span>Nettoyer (30j)</span>
                    </button>
                  </div>
                </div>

                {exportFiles.length === 0 ? (
                  <div className="text-center py-16">
                    <div className="w-16 h-16 mx-auto mb-4 bg-slate-100 rounded-full flex items-center justify-center">
                      <FileText className="w-8 h-8 text-slate-400" />
                    </div>
                    <p className="text-slate-500">Aucun fichier d'export trouvé</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-slate-200">
                      <thead className="bg-slate-800 text-white">
                        <tr>
                          <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">
                            Fichier
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">
                            Taille
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">
                            Date création
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">
                            Actions
                          </th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-slate-200">
                        {exportFiles.map((file, index) => (
                          <tr key={index} className="hover:bg-slate-50 transition-colors">
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="flex items-center">
                                <FileSpreadsheet className="w-5 h-5 text-emerald-500 mr-3" />
                                <span className="text-sm font-medium text-slate-900">{file.filename}</span>
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500">
                              {(file.size_bytes / 1024).toFixed(1)} KB
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500">
                              {new Date(file.created_at).toLocaleDateString('fr-FR')}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500">
                              <button
                                onClick={() => downloadFile(file.filename)}
                                className="p-2 text-blue-600 hover:text-blue-900 hover:bg-blue-50 rounded-lg transition-colors"
                                title="Télécharger"
                              >
                                <Download className="w-4 h-4" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'custom' && (
              <div>
                <h3 className="text-lg font-semibold text-slate-800 mb-6">Export Personnalisé</h3>
                
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">Mois début</label>
                    <select
                      value={customExport.startMonth}
                      onChange={(e) => setCustomExport({...customExport, startMonth: parseInt(e.target.value)})}
                      className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                    >
                      {Array.from({length: 12}, (_, i) => (
                        <option key={i+1} value={i+1}>
                          {new Date(2024, i).toLocaleDateString('fr-FR', { month: 'long' })}
                        </option>
                      ))}
                    </select>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">Année début</label>
                    <select
                      value={customExport.startYear}
                      onChange={(e) => setCustomExport({...customExport, startYear: parseInt(e.target.value)})}
                      className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                    >
                      {Array.from({length: 5}, (_, i) => {
                        const year = new Date().getFullYear() - 2 + i;
                        return <option key={year} value={year}>{year}</option>;
                      })}
                    </select>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">Mois fin</label>
                    <select
                      value={customExport.endMonth}
                      onChange={(e) => setCustomExport({...customExport, endMonth: parseInt(e.target.value)})}
                      className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                    >
                      {Array.from({length: 12}, (_, i) => (
                        <option key={i+1} value={i+1}>
                          {new Date(2024, i).toLocaleDateString('fr-FR', { month: 'long' })}
                        </option>
                      ))}
                    </select>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">Année fin</label>
                    <select
                      value={customExport.endYear}
                      onChange={(e) => setCustomExport({...customExport, endYear: parseInt(e.target.value)})}
                      className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                    >
                      {Array.from({length: 5}, (_, i) => {
                        const year = new Date().getFullYear() - 2 + i;
                        return <option key={year} value={year}>{year}</option>;
                      })}
                    </select>
                  </div>
                </div>
                
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
                  <div className="flex items-center space-x-2">
                    <Calendar className="w-5 h-5 text-blue-500" />
                    <span className="font-medium text-blue-700">Période sélectionnée:</span>
                  </div>
                  <p className="text-blue-600 mt-1">
                    Du {customExport.startMonth.toString().padStart(2, '0')}/{customExport.startYear} 
                    au {customExport.endMonth.toString().padStart(2, '0')}/{customExport.endYear}
                  </p>
                </div>
                
                <button
                  onClick={exportCustomPeriod}
                  disabled={loading}
                  className="w-full flex items-center justify-center space-x-2 py-2.5 px-4 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium"
                >
                  {loading ? (
                    <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />
                  ) : (
                    <Download className="w-4 h-4" />
                  )}
                  <span>{loading ? 'Export en cours...' : 'Exporter la période personnalisée'}</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default SAPExportComponent;