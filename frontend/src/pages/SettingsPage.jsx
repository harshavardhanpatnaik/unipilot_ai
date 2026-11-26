import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Settings,
  User,
  Key,
  ShieldCheck,
  LogOut,
  CheckCircle2,
  Lock,
  AlertTriangle,
  ExternalLink,
  Check,
  RefreshCw,
  Trash2,
  Eye,
  EyeOff,
  Sparkles,
  Zap,
  Globe,
  ShieldAlert,
  Laptop,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  Button,
  Badge,
  Alert,
  Tabs,
  Spinner,
} from '../components/ui';
import * as llmService from '../services/llm.service';
import * as googleFlowService from '../services/googleFlow.service';
import imageJobService from '../services/imageJob.service';

/**
 * Settings & Account Management page.
 * Tactile Claymorphism layout with horizontal segmented pill tabs,
 * 5-card AI provider selector grid, and Google Flow Studio controls.
 */
export function SettingsPage() {
  const { user, logout } = useAuth();
  const [activeTab, setActiveTab] = useState('byok');

  // BYOK State
  const [providers, setProviders] = useState([]);
  const [userConfigs, setUserConfigs] = useState([]);
  const [activeConfig, setActiveConfig] = useState(null);
  const [loadingByok, setLoadingByok] = useState(false);
  const [selectedProviderId, setSelectedProviderId] = useState('gemini');
  const [selectedModel, setSelectedModel] = useState('');
  const [customModelId, setCustomModelId] = useState('');
  const [refreshingModels, setRefreshingModels] = useState(false);
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [testing, setTesting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [feedback, setFeedback] = useState(null);

  // Google Flow State
  const [googleFlowStatus, setGoogleFlowStatus] = useState(null);
  const [loadingGf, setLoadingGf] = useState(false);
  const [connectingGf, setConnectingGf] = useState(false);
  const [verifyingGf, setVerifyingGf] = useState(false);
  const [gfFeedback, setGfFeedback] = useState(null);
  const gfPollingTimerRef = useRef(null);
  const isPollingGfRef = useRef(false);

  // Image Style Memory State (Phase 4)
  const [imageInstructions, setImageInstructions] = useState('');
  const [savingImageMemory, setSavingImageMemory] = useState(false);
  const [imageMemoryMsg, setImageMemoryMsg] = useState('');

  useEffect(() => {
    if (activeTab === 'profile') {
      imageJobService
        .getImageInstructions()
        .then((res) => setImageInstructions(res?.imageInstructions || ''))
        .catch(() => {});
    }
  }, [activeTab]);

  const tabs = [
    { id: 'byok', label: 'AI Providers & BYOK', icon: Key },
    { id: 'googleFlow', label: 'Google Flow Studio', icon: Sparkles },
    { id: 'profile', label: 'Account & Profile', icon: User },
    { id: 'security', label: 'Security', icon: ShieldCheck },
  ];

  const loadByokData = useCallback(async () => {
    setLoadingByok(true);
    setFeedback(null);
    try {
      const [provList, configData] = await Promise.all([
        llmService.getSupportedProviders(),
        llmService.getUserConfigs(),
      ]);
      setProviders(provList);
      const configs = configData.configurations || [];
      setUserConfigs(configs);
      setActiveConfig(configData.activeConfig || null);

      const activeProv =
        configData.activeConfig?.providerId ||
        configs[0]?.providerId ||
        (provList[0]?.id || 'openrouter');
      setSelectedProviderId(activeProv);

      const foundProv = provList.find((p) => p.id === activeProv);
      const savedForProv = configs.find((c) => c.providerId === activeProv);
      setSelectedModel(savedForProv?.selectedModel || foundProv?.defaultModel || '');
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.message || 'Failed to load provider configurations.',
      });
    } finally {
      setLoadingByok(false);
    }
  }, []);

  useEffect(() => {
    if (activeTab === 'byok') {
      loadByokData();
    }
  }, [activeTab, loadByokData]);

  const stopGfPolling = useCallback(() => {
    if (gfPollingTimerRef.current) {
      clearInterval(gfPollingTimerRef.current);
      gfPollingTimerRef.current = null;
    }
    isPollingGfRef.current = false;
    setConnectingGf(false);
  }, []);

  const loadGoogleFlowStatus = useCallback(async () => {
    setLoadingGf(true);
    setGfFeedback(null);
    try {
      const data = await googleFlowService.getStatus();
      setGoogleFlowStatus(data);
      if (['connecting', 'launching_browser', 'awaiting_manual_login', 'verifying'].includes(data?.status)) {
        setConnectingGf(true);
      } else {
        setConnectingGf(false);
      }
    } catch (err) {
      setGfFeedback({
        type: 'error',
        message: err.message || 'Failed to load Google Flow status.',
      });
    } finally {
      setLoadingGf(false);
    }
  }, []);

  useEffect(() => {
    if (activeTab === 'googleFlow') {
      loadGoogleFlowStatus();
    }
    return () => {
      stopGfPolling();
    };
  }, [activeTab, loadGoogleFlowStatus, stopGfPolling]);

  const handleVerifyGoogleFlow = async (showWarning = true) => {
    setVerifyingGf(true);
    setGfFeedback(null);
    try {
      const res = await googleFlowService.verify();
      if (res.authenticated) {
        stopGfPolling();
        setGoogleFlowStatus(res.session);
        setGfFeedback({
          type: 'success',
          message: res.message || 'Google account verified and connected successfully!',
        });
      } else {
        setGoogleFlowStatus(res.session);
        if (showWarning) {
          setGfFeedback({
            type: 'warning',
            message: res.message || 'Google sign-in has not been completed in the Chrome window yet.',
          });
        }
      }
      return res;
    } catch (err) {
      if (showWarning) {
        setGfFeedback({
          type: 'error',
          message: err.message || 'Failed to verify Google Flow session.',
        });
      }
    } finally {
      setVerifyingGf(false);
    }
  };

  const handleConnectGoogleFlow = async () => {
    stopGfPolling();
    setConnectingGf(true);
    setGfFeedback(null);
    try {
      const data = await googleFlowService.connect();
      setGoogleFlowStatus(data);
      setGfFeedback({
        type: 'info',
        message: 'A Google Chrome window has opened on your Windows desktop. Please complete your Google sign-in and any 2FA/verification prompts.',
      });

      const startTime = Date.now();
      const MAX_POLL_TIME_MS = 180000;

      gfPollingTimerRef.current = setInterval(async () => {
        if (isPollingGfRef.current) return;
        isPollingGfRef.current = true;
        try {
          if (Date.now() - startTime > MAX_POLL_TIME_MS) {
            stopGfPolling();
            setGoogleFlowStatus((prev) => ({
              ...(prev || {}),
              status: 'authentication_failed',
              lastErrorCode: 'TIMEOUT',
            }));
            setGfFeedback({
              type: 'error',
              message: 'Authentication session timed out (3 minutes). Please try connecting again.',
            });
            return;
          }

          const verifyRes = await googleFlowService.verify();
          if (!gfPollingTimerRef.current) return;

          if (verifyRes.authenticated) {
            stopGfPolling();
            setGoogleFlowStatus(verifyRes.session);
            setGfFeedback({
              type: 'success',
              message: 'Google Flow account connected successfully! Dedicated session is securely isolated.',
            });
          } else if (['disconnected', 'launch_failed', 'authentication_failed', 'expired'].includes(verifyRes.session?.status)) {
            stopGfPolling();
            setGoogleFlowStatus(verifyRes.session);
          } else {
            setGoogleFlowStatus(verifyRes.session);
          }
        } catch {
          // Keep polling
        } finally {
          isPollingGfRef.current = false;
        }
      }, 4000);
    } catch (err) {
      stopGfPolling();
      setGoogleFlowStatus((prev) => ({
        ...(prev || {}),
        status: 'launch_failed',
        lastErrorCode: err.message || 'LAUNCH_FAILED',
      }));
      setGfFeedback({
        type: 'error',
        message: err.message || 'Failed to start Google Flow connection.',
      });
    }
  };

  const handleDisconnectGoogleFlow = async () => {
    stopGfPolling();
    setLoadingGf(true);
    setGfFeedback(null);
    try {
      const res = await googleFlowService.disconnect();
      setGoogleFlowStatus(res);
      setGfFeedback({
        type: 'info',
        message: 'Google Flow account disconnected. Dedicated profile and credentials were permanently removed.',
      });
    } catch (err) {
      setGfFeedback({
        type: 'error',
        message: err.message || 'Failed to disconnect Google Flow.',
      });
    } finally {
      setLoadingGf(false);
    }
  };

  const handleCancelGoogleFlow = async () => {
    stopGfPolling();
    try {
      const res = await googleFlowService.cancel();
      setGoogleFlowStatus(res);
      setGfFeedback({
        type: 'info',
        message: 'Authentication attempt cancelled. Browser window closed.',
      });
    } catch (err) {
      setGfFeedback({
        type: 'error',
        message: err.message || 'Failed to cancel authentication.',
      });
    }
  };

  const handleSelectProvider = (provId) => {
    setSelectedProviderId(provId);
    setApiKeyInput('');
    setFeedback(null);

    const foundProv = providers.find((p) => p.id === provId);
    const existingConfig = userConfigs.find((c) => c.providerId === provId);
    setSelectedModel(existingConfig?.selectedModel || foundProv?.defaultModel || '');
  };

  const currentProvider = providers.find((p) => p.id === selectedProviderId);
  const existingConfigForSelected = userConfigs.find((c) => c.providerId === selectedProviderId);
  const isActiveSelected = activeConfig?.providerId === selectedProviderId;

  const handleTestConnection = async () => {
    if (!currentProvider) return;
    setTesting(true);
    setFeedback(null);

    try {
      const payload = {
        providerId: selectedProviderId,
        selectedModel: selectedModel || currentProvider.defaultModel,
      };
      if (apiKeyInput.trim()) {
        payload.apiKey = apiKeyInput.trim();
      }

      const res = await llmService.testConnection(payload);
      setFeedback({
        type: 'success',
        message: res.message || 'Connection verified successfully.',
        latencyMs: res.data?.latencyMs,
      });

      const updatedConfigs = await llmService.getUserConfigs();
      setUserConfigs(updatedConfigs.configurations || []);
      setActiveConfig(updatedConfigs.activeConfig || null);
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.message || 'Connection test failed. Please verify your API key and quota.',
      });
    } finally {
      setTesting(false);
    }
  };

  const handleRefreshModels = async (targetProvId = selectedProviderId) => {
    if (!targetProvId) return;
    setRefreshingModels(true);
    try {
      const res = await llmService.getLiveProviderModels(targetProvId);
      if (Array.isArray(res.models) && res.models.length > 0) {
        setProviders((prev) =>
          prev.map((p) => (p.id === targetProvId ? { ...p, models: res.models } : p))
        );
      }
      setFeedback({
        type: res.live ? 'success' : 'info',
        message: res.message || `Updated available models for ${targetProvId}.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.message || 'Failed to refresh live models.',
      });
    } finally {
      setRefreshingModels(false);
    }
  };

  const handleSaveConfig = async (e) => {
    e.preventDefault();
    if (!apiKeyInput.trim() && !existingConfigForSelected) {
      setFeedback({
        type: 'error',
        message: 'Please enter a valid API key.',
      });
      return;
    }

    setSaving(true);
    setFeedback(null);

    const effectiveModel = customModelId.trim() || selectedModel || currentProvider.defaultModel;

    try {
      const payload = {
        providerId: selectedProviderId,
        selectedModel: effectiveModel,
        setActive: true,
      };
      if (apiKeyInput.trim()) {
        payload.apiKey = apiKeyInput.trim();
      }

      await llmService.saveUserConfig(payload);
      const hadNewKey = Boolean(apiKeyInput.trim());
      setApiKeyInput('');
      setCustomModelId('');
      setSelectedModel(effectiveModel);

      if (hadNewKey) {
        await handleRefreshModels(selectedProviderId);
      }

      setFeedback({
        type: 'success',
        message: hadNewKey
          ? `${currentProvider.name} API key encrypted and saved successfully.`
          : `${currentProvider.name} model selection updated to "${effectiveModel}".`,
      });

      const updatedConfigs = await llmService.getUserConfigs();
      setUserConfigs(updatedConfigs.configurations || []);
      setActiveConfig(updatedConfigs.activeConfig || null);
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.message || 'Failed to save configuration.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteConfig = async () => {
    if (!window.confirm(`Are you sure you want to remove your ${currentProvider.name} API key?`)) {
      return;
    }

    setDeleting(true);
    setFeedback(null);

    try {
      await llmService.deleteUserConfig(selectedProviderId);
      setApiKeyInput('');
      setFeedback({
        type: 'info',
        message: `${currentProvider.name} configuration deleted.`,
      });

      const updatedConfigs = await llmService.getUserConfigs();
      setUserConfigs(updatedConfigs.configurations || []);
      setActiveConfig(updatedConfigs.activeConfig || null);
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.message || 'Failed to delete configuration.',
      });
    } finally {
      setDeleting(false);
    }
  };

  const handleSetActive = async () => {
    try {
      await llmService.setActiveConfig(selectedProviderId);
      const updatedConfigs = await llmService.getUserConfigs();
      setUserConfigs(updatedConfigs.configurations || []);
      setActiveConfig(updatedConfigs.activeConfig || null);
      setFeedback({
        type: 'success',
        message: `${currentProvider.name} is now your active AI provider.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.message || 'Failed to activate provider.',
      });
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Header + Horizontal Segmented Clay Pill Bar */}
      <div className="clay-surface-ivory p-6 space-y-5 clay-reveal">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 clay-squircle-forest flex items-center justify-center flex-shrink-0">
              <Settings className="w-6 h-6 text-clay-sage" />
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h1 className="text-2xl font-extrabold text-clay-forest">Settings & Preferences</h1>
                <Badge variant="sage">Account</Badge>
              </div>
              <p className="text-xs sm:text-sm text-clay-olive mt-0.5">
                Manage your BYOK AI providers, Google Flow Studio, profile, and session security.
              </p>
            </div>
          </div>
        </div>

        <Tabs tabs={tabs} activeTab={activeTab} onChange={setActiveTab} />
      </div>

      {/* Tab 1: BYOK AI Providers */}
      {activeTab === 'byok' && (
        <div className="space-y-6 clay-reveal">
          <Alert variant="info" title="Mandatory Per-Student BYOK Architecture">
            UniPilot AI operates strictly with student-owned credentials across Google Gemini, Groq, OpenRouter, OpenAI, and Anthropic. Keys are encrypted at rest with server-side <strong>AES-256-GCM</strong>.
          </Alert>

          {loadingByok ? (
            <div className="clay-surface-ivory py-14 flex justify-center">
              <Spinner label="Loading provider configurations..." />
            </div>
          ) : (
            <>
              {/* 5-Card Tactile Selector Grid */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-clay-forest">
                    Select AI Provider
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    loading={refreshingModels}
                    onClick={() => handleRefreshModels(selectedProviderId)}
                    icon={RefreshCw}
                  >
                    Refresh Available Models
                  </Button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                  {providers.map((prov) => {
                    const isConfigured = userConfigs.some((c) => c.providerId === prov.id);
                    const isActive = activeConfig?.providerId === prov.id;
                    const isSelected = selectedProviderId === prov.id;

                    return (
                      <button
                        key={prov.id}
                        type="button"
                        onClick={() => handleSelectProvider(prov.id)}
                        className={`text-left p-4 rounded-[24px] transition-all flex flex-col justify-between gap-2 ${
                          isSelected
                            ? 'clay-surface-sage ring-2 ring-clay-terracotta/55'
                            : 'clay-surface-ivory clay-surface-ivory-hover'
                        }`}
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-sm font-extrabold text-clay-forest truncate">
                              {prov.name}
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-1">
                            {isActive && (
                              <Badge variant="terracotta" className="text-[9px] px-2 py-0.5">
                                <Zap className="w-2.5 h-2.5 mr-0.5" /> Active
                              </Badge>
                            )}
                            {!isActive && isConfigured && (
                              <Badge variant="forest" className="text-[9px] px-2 py-0.5">
                                Saved
                              </Badge>
                            )}
                          </div>
                          <p className="text-[11px] text-clay-olive line-clamp-2">
                            {prov.description}
                          </p>
                        </div>

                        <div className="pt-2 border-t border-clay-forest/10 text-[10px] font-mono text-clay-forest/80 truncate">
                          {prov.defaultModel}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {feedback && (
                <Alert
                  variant={feedback.type === 'error' ? 'error' : feedback.type === 'success' ? 'success' : 'info'}
                  title={feedback.type === 'error' ? 'Action Failed' : feedback.type === 'success' ? 'Success' : 'Notice'}
                  onDismiss={() => setFeedback(null)}
                >
                  <p>{feedback.message}</p>
                  {feedback.latencyMs && (
                    <p className="mt-1 font-mono text-[11px] opacity-80">
                      Response latency: {feedback.latencyMs}ms
                    </p>
                  )}
                </Alert>
              )}

              {/* Unified Raised Configuration Clay Panel */}
              {currentProvider && (
                <Card>
                  <CardHeader>
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2.5">
                          <h2 className="text-lg font-extrabold text-clay-forest">
                            Configure {currentProvider.name}
                          </h2>
                          {isActiveSelected ? (
                            <Badge variant="terracotta">Active Model</Badge>
                          ) : existingConfigForSelected ? (
                            <Badge variant="sage">Saved</Badge>
                          ) : (
                            <Badge variant="neutral">Not Configured</Badge>
                          )}
                        </div>
                        <p className="text-xs text-clay-olive mt-0.5">
                          {currentProvider.description}
                        </p>
                      </div>

                      <a
                        href={currentProvider.docUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="clay-pill-ivory px-4 py-2 text-xs inline-flex items-center gap-1.5 self-start sm:self-auto"
                      >
                        <span>Get API Key</span>
                        <ExternalLink className="w-3.5 h-3.5 text-clay-terracotta" />
                      </a>
                    </div>
                  </CardHeader>

                  <CardContent className="space-y-5">
                    {existingConfigForSelected && (
                      <div className="clay-recessed-ivory p-4 space-y-3">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                          <div>
                            <span className="text-clay-olive">Stored Credential: </span>
                            <span className="font-mono font-bold text-clay-forest">
                              {existingConfigForSelected.keyHint}
                            </span>
                            <span className="ml-2 text-clay-olive">(AES-256-GCM Encrypted)</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-clay-olive">Status:</span>
                            <Badge
                              variant={
                                existingConfigForSelected.connectionStatus === 'verified'
                                  ? 'sage'
                                  : existingConfigForSelected.connectionStatus === 'failed'
                                  ? 'warning'
                                  : 'neutral'
                              }
                            >
                              {existingConfigForSelected.connectionStatus}
                            </Badge>
                          </div>
                        </div>

                        {existingConfigForSelected.lastTestedAt && (
                          <div className="text-[11px] text-clay-olive">
                            Last tested:{' '}
                            <span className="text-clay-forest font-semibold">
                              {new Date(existingConfigForSelected.lastTestedAt).toLocaleString()}
                            </span>
                          </div>
                        )}

                        <div className="flex flex-wrap items-center gap-2.5 pt-1">
                          <Button
                            variant="secondary"
                            size="sm"
                            loading={testing}
                            onClick={handleTestConnection}
                            icon={RefreshCw}
                          >
                            Test Saved Key
                          </Button>

                          {!isActiveSelected && (
                            <Button variant="sage" size="sm" onClick={handleSetActive} icon={Zap}>
                              Set as Active Provider
                            </Button>
                          )}

                          <Button
                            variant="outline"
                            size="sm"
                            loading={deleting}
                            onClick={handleDeleteConfig}
                            icon={Trash2}
                          >
                            Delete Key
                          </Button>
                        </div>
                      </div>
                    )}

                    <form onSubmit={handleSaveConfig} className="space-y-4">
                      <div>
                        <label className="block text-xs font-bold text-clay-forest mb-1.5" htmlFor="model-select">
                          Model Identifier
                        </label>
                        <select
                          id="model-select"
                          value={selectedModel}
                          onChange={(e) => {
                            setSelectedModel(e.target.value);
                            setCustomModelId('');
                          }}
                          className="w-full px-4 py-2.5 text-xs sm:text-sm clay-recessed-ivory font-semibold text-clay-forest"
                        >
                          {selectedModel &&
                            !currentProvider.models.some((m) => m.id === selectedModel) && (
                              <option value={selectedModel}>
                                {selectedModel} (Custom / Saved)
                              </option>
                            )}
                          {currentProvider.models.map((m) => (
                            <option key={m.id} value={m.id}>
                              {m.name} ({m.contextWindow}) - {m.id}
                            </option>
                          ))}
                        </select>
                        <p className="mt-1.5 text-[11px] text-clay-olive">
                          {currentProvider.models.find((m) => m.id === selectedModel)?.description}
                        </p>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-clay-forest mb-1.5" htmlFor="custom-model-input">
                          Custom Model ID (Optional)
                        </label>
                        <input
                          id="custom-model-input"
                          type="text"
                          value={customModelId}
                          onChange={(e) => setCustomModelId(e.target.value)}
                          placeholder={`e.g. ${currentProvider.defaultModel} (overrides dropdown if set)`}
                          className="w-full px-4 py-2.5 text-xs sm:text-sm clay-recessed-ivory font-mono text-clay-forest placeholder-clay-olive/70"
                        />
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <label className="block text-xs font-bold text-clay-forest" htmlFor="api-key-input">
                            {existingConfigForSelected ? 'Update Stored API Key (Optional)' : 'API Key Credential'}
                          </label>
                          <span className="text-[11px] text-clay-olive">
                            {existingConfigForSelected ? 'Leave empty to preserve existing key' : 'Never logged or exposed'}
                          </span>
                        </div>
                        <div className="relative">
                          <input
                            id="api-key-input"
                            type={showKey ? 'text' : 'password'}
                            autoComplete="off"
                            value={apiKeyInput}
                            onChange={(e) => setApiKeyInput(e.target.value)}
                            placeholder={
                              existingConfigForSelected
                                ? `Stored: ${existingConfigForSelected.keyHint}`
                                : `Paste your ${currentProvider.name} API key...`
                            }
                            className="w-full pl-4 pr-11 py-2.5 text-xs sm:text-sm clay-recessed-ivory font-mono text-clay-forest placeholder-clay-olive/70"
                          />
                          <button
                            type="button"
                            onClick={() => setShowKey(!showKey)}
                            className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-clay-olive hover:text-clay-forest"
                            aria-label={showKey ? 'Hide API key' : 'Show API key'}
                          >
                            {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>

                      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-3 pt-2">
                        {apiKeyInput.trim() && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            loading={testing}
                            onClick={handleTestConnection}
                            icon={RefreshCw}
                          >
                            Test Key Before Saving
                          </Button>
                        )}

                        <Button
                          type="submit"
                          variant="primary"
                          size="sm"
                          loading={saving}
                          disabled={!apiKeyInput.trim() && !existingConfigForSelected}
                          icon={apiKeyInput.trim() ? Lock : Check}
                        >
                          {apiKeyInput.trim()
                            ? 'Save & Encrypt Key'
                            : existingConfigForSelected
                            ? 'Update Model Selection'
                            : 'Save & Encrypt Key'}
                        </Button>
                      </div>
                    </form>
                  </CardContent>
                </Card>
              )}
            </>
          )}
        </div>
      )}

      {/* Tab 2: Google Flow Studio */}
      {activeTab === 'googleFlow' && (
        <div className="space-y-6 clay-reveal">
          {gfFeedback && (
            <Alert
              variant={gfFeedback.type === 'error' ? 'error' : gfFeedback.type === 'success' ? 'success' : gfFeedback.type === 'warning' ? 'warning' : 'info'}
              onDismiss={() => setGfFeedback(null)}
              dismissible
            >
              <p className="text-xs">{gfFeedback.message}</p>
            </Alert>
          )}

          {loadingGf && !googleFlowStatus ? (
            <Card>
              <CardContent className="flex items-center justify-center py-12">
                <Spinner size="lg" label="Loading Google Flow status..." />
              </CardContent>
            </Card>
          ) : (
            <>
              <Card>
                <CardHeader>
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <CardTitle icon={Sparkles}>
                      <div>
                        <h2 className="text-base font-extrabold text-clay-forest">
                          Google Flow Experimental AI Connection
                        </h2>
                        <p className="text-xs text-clay-olive">
                          Connect your personal Google account to power Image Studio and visual workflows.
                        </p>
                      </div>
                    </CardTitle>

                    <div className="flex items-center gap-2">
                      {googleFlowStatus?.status === 'connected' && (
                        <Badge variant="success">
                          <CheckCircle2 className="w-3 h-3 mr-1" /> Connected
                        </Badge>
                      )}
                      {googleFlowStatus?.status === 'launching_browser' && (
                        <Badge variant="warning">Launching Browser...</Badge>
                      )}
                      {(googleFlowStatus?.status === 'awaiting_manual_login' || googleFlowStatus?.status === 'connecting' || connectingGf) && (
                        <Badge variant="warning">Manual Sign-In...</Badge>
                      )}
                      {googleFlowStatus?.status === 'verifying' && (
                        <Badge variant="warning">Verifying...</Badge>
                      )}
                      {['launch_failed', 'authentication_failed', 'error', 'expired'].includes(googleFlowStatus?.status) && (
                        <Badge variant="error">
                          <AlertTriangle className="w-3 h-3 mr-1" /> {googleFlowStatus.status.replace('_', ' ')}
                        </Badge>
                      )}
                      {(!googleFlowStatus || googleFlowStatus?.status === 'disconnected') && !connectingGf && (
                        <Badge variant="neutral">Disconnected</Badge>
                      )}
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="space-y-6">
                  {(!googleFlowStatus || googleFlowStatus?.status === 'disconnected') && !connectingGf && (
                    <div className="space-y-5">
                      <div className="clay-recessed-ivory p-5 flex items-start gap-3.5">
                        <div className="w-10 h-10 clay-squircle-forest flex items-center justify-center flex-shrink-0">
                          <Globe className="w-5 h-5 text-clay-sage" />
                        </div>
                        <div>
                          <h3 className="text-sm font-bold text-clay-forest">
                            Manual Desktop Authentication
                          </h3>
                          <p className="text-xs text-clay-olive mt-1 leading-relaxed">
                            Clicking <strong>Connect Google Account</strong> opens a dedicated Chrome window with an isolated student profile so you can sign in directly and complete 2FA safely.
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-2">
                        <span className="text-xs text-clay-olive font-medium">
                          No Google account connected
                        </span>
                        <Button
                          variant="primary"
                          onClick={handleConnectGoogleFlow}
                          disabled={connectingGf}
                          icon={Sparkles}
                        >
                          Connect Google Account
                        </Button>
                      </div>
                    </div>
                  )}

                  {googleFlowStatus?.status === 'launching_browser' && (
                    <div className="clay-surface-sage p-6 text-center space-y-4">
                      <div className="w-12 h-12 mx-auto clay-squircle-forest flex items-center justify-center animate-pulse">
                        <Laptop className="w-6 h-6 text-clay-sage" />
                      </div>
                      <div>
                        <h3 className="text-sm font-bold text-clay-forest">Launching Google Chrome...</h3>
                        <p className="text-xs text-clay-forest/80 mt-1">
                          Starting your installed Google Chrome browser with a dedicated isolated profile.
                        </p>
                      </div>
                    </div>
                  )}

                  {(googleFlowStatus?.status === 'awaiting_manual_login' || googleFlowStatus?.status === 'connecting' || connectingGf) &&
                    googleFlowStatus?.status !== 'launching_browser' && (
                      <div className="clay-surface-sage p-6 text-center space-y-4">
                        <div className="w-12 h-12 mx-auto clay-squircle-forest flex items-center justify-center animate-pulse">
                          <Laptop className="w-6 h-6 text-clay-sage" />
                        </div>
                        <div>
                          <h3 className="text-sm font-bold text-clay-forest">Manual Sign-In in Progress</h3>
                          <p className="text-xs text-clay-forest/80 mt-1 max-w-lg mx-auto">
                            Complete your Google sign-in and any 2FA prompts in the opened Chrome window.
                          </p>
                        </div>
                        <div className="flex items-center justify-center gap-3 pt-2">
                          <Button
                            variant="primary"
                            size="sm"
                            loading={verifyingGf}
                            onClick={() => handleVerifyGoogleFlow(true)}
                            icon={CheckCircle2}
                          >
                            Verify Connection Now
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={handleCancelGoogleFlow}
                            icon={XCircle}
                          >
                            Cancel Authentication
                          </Button>
                        </div>
                      </div>
                    )}

                  {googleFlowStatus?.status === 'connected' && !connectingGf && (
                    <div className="space-y-5">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="clay-recessed-ivory p-4">
                          <span className="text-[11px] font-bold text-clay-olive uppercase tracking-wider block mb-1">
                            Connected Account
                          </span>
                          <span className="text-xs font-bold text-clay-forest font-mono">
                            {googleFlowStatus.accountEmail || 'Google User Session'}
                          </span>
                        </div>
                        <div className="clay-recessed-ivory p-4">
                          <span className="text-[11px] font-bold text-clay-olive uppercase tracking-wider block mb-1">
                            Connected Since
                          </span>
                          <span className="text-xs font-semibold text-clay-forest">
                            {googleFlowStatus.connectedAt ? new Date(googleFlowStatus.connectedAt).toLocaleString() : 'Active session'}
                          </span>
                        </div>
                        <div className="clay-recessed-ivory p-4">
                          <span className="text-[11px] font-bold text-clay-olive uppercase tracking-wider block mb-1">
                            Last Verified
                          </span>
                          <span className="text-xs font-semibold text-clay-forest">
                            {googleFlowStatus.lastVerifiedAt ? new Date(googleFlowStatus.lastVerifiedAt).toLocaleString() : 'Recently'}
                          </span>
                        </div>
                        <div className="clay-recessed-ivory p-4">
                          <span className="text-[11px] font-bold text-clay-olive uppercase tracking-wider block mb-1">
                            Credential Security
                          </span>
                          <span className="text-xs text-clay-terracottaDeep font-bold flex items-center gap-1.5">
                            <Lock className="w-3.5 h-3.5" />
                            Dedicated Isolated Profile
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-clay-forest/10">
                        <span className="text-xs text-clay-olive">
                          Dedicated profile persists across restarts. No personal cookies accessed.
                        </span>
                        <div className="flex items-center gap-3">
                          <Button
                            variant="outline"
                            size="sm"
                            loading={verifyingGf}
                            onClick={() => handleVerifyGoogleFlow(true)}
                            icon={RefreshCw}
                          >
                            Re-verify Status
                          </Button>
                          <Button
                            variant="danger"
                            size="sm"
                            loading={loadingGf}
                            onClick={handleDisconnectGoogleFlow}
                            icon={LogOut}
                          >
                            Disconnect Account
                          </Button>
                        </div>
                      </div>
                    </div>
                  )}

                  {['launch_failed', 'authentication_failed', 'error', 'expired'].includes(googleFlowStatus?.status) &&
                    !connectingGf && (
                      <div className="space-y-4">
                        <div className="clay-recessed-ivory p-4 flex items-start gap-3">
                          <ShieldAlert className="w-5 h-5 text-clay-terracottaDeep flex-shrink-0 mt-0.5" />
                          <div>
                            <h3 className="text-xs font-bold text-clay-forest">
                              {googleFlowStatus.status === 'expired'
                                ? 'Google Session Has Expired'
                                : 'Authentication Did Not Complete'}
                            </h3>
                            <p className="text-xs text-clay-terracottaDeep mt-1">
                              {googleFlowStatus.status === 'expired'
                                ? 'Session Expired. Please reconnect your Google account to continue using Google Flow.'
                                : `Status: ${googleFlowStatus.status.replace('_', ' ')}${googleFlowStatus.lastErrorCode ? ` (${googleFlowStatus.lastErrorCode})` : ''}`}
                            </p>
                          </div>
                        </div>

                        <div className="flex justify-end gap-3">
                          <Button variant="outline" size="sm" onClick={handleDisconnectGoogleFlow}>
                            Reset
                          </Button>
                          <Button variant="primary" size="sm" onClick={handleConnectGoogleFlow} icon={RefreshCw}>
                            {googleFlowStatus.status === 'expired' ? 'Reconnect Google Account' : 'Retry Connection'}
                          </Button>
                        </div>
                      </div>
                    )}
                </CardContent>
              </Card>
            </>
          )}
        </div>
      )}

      {/* Tab 3: Profile */}
      {activeTab === 'profile' && (
        <div className="space-y-6 clay-reveal">
          <Card>
            <CardHeader>
              <CardTitle icon={User}>
                <h2 className="text-base font-extrabold text-clay-forest">Student Profile Information</h2>
                <p className="text-xs text-clay-olive">
                  Account details registered in the UniPilot database
                </p>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="clay-recessed-ivory p-4">
                  <span className="text-xs text-clay-olive block mb-0.5">Full Name</span>
                  <span className="text-sm font-bold text-clay-forest">{user?.name || 'N/A'}</span>
                </div>
                <div className="clay-recessed-ivory p-4">
                  <span className="text-xs text-clay-olive block mb-0.5">Email Address</span>
                  <span className="text-sm font-mono font-bold text-clay-forest">{user?.email || 'N/A'}</span>
                </div>
                <div className="clay-recessed-ivory p-4">
                  <span className="text-xs text-clay-olive block mb-0.5">Account Status</span>
                  <span className="inline-flex items-center gap-1.5 mt-0.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-clay-terracotta" />
                    <span className="text-xs font-extrabold text-clay-forest uppercase">
                      {user?.status || 'Active'}
                    </span>
                  </span>
                </div>
                <div className="clay-recessed-ivory p-4">
                  <span className="text-xs text-clay-olive block mb-0.5">Student Tenancy ID</span>
                  <span className="text-xs font-mono text-clay-forest break-all">{user?.id || 'N/A'}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Image Style Memory (Phase 4) */}
          <Card>
            <CardHeader>
              <CardTitle icon={Sparkles}>
                <h2 className="text-base font-extrabold text-clay-forest">Image Style Memory</h2>
                <p className="text-xs text-clay-olive">
                  Persistent visual preferences automatically applied by the AI Academic Assistant
                </p>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {imageMemoryMsg && (
                <Alert variant="success" dismissible onDismiss={() => setImageMemoryMsg('')}>
                  {imageMemoryMsg}
                </Alert>
              )}
              <textarea
                rows={4}
                maxLength={1500}
                value={imageInstructions}
                onChange={(e) => setImageInstructions(e.target.value)}
                placeholder="No saved visual preferences yet. Give feedback on generated images in AI Academic Assistant or type rules here (e.g., 'Always use clean minimal vector diagrams with dark labels')."
                className="w-full clay-recessed-ivory p-3.5 text-xs sm:text-sm text-clay-forest placeholder-clay-olive/70 resize-y"
              />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={savingImageMemory || !imageInstructions}
                  onClick={async () => {
                    setSavingImageMemory(true);
                    try {
                      await imageJobService.updateImageInstructions('');
                      setImageInstructions('');
                      setImageMemoryMsg('Image Style Memory cleared.');
                    } finally {
                      setSavingImageMemory(false);
                    }
                  }}
                >
                  Clear Memory
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  loading={savingImageMemory}
                  onClick={async () => {
                    setSavingImageMemory(true);
                    try {
                      const res = await imageJobService.updateImageInstructions(imageInstructions);
                      setImageInstructions(res.imageInstructions || '');
                      setImageMemoryMsg('Image Style Memory saved.');
                    } finally {
                      setSavingImageMemory(false);
                    }
                  }}
                >
                  Save Image Instructions
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle icon={LogOut}>
                <h2 className="text-base font-extrabold text-clay-forest">Session Management</h2>
                <p className="text-xs text-clay-olive">Sign out of your current session on this device</p>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-xs text-clay-olive mb-4 leading-relaxed">
                Signing out revokes your active token session and clears the secure authentication cookie.
              </p>
              <Button variant="danger" size="sm" icon={LogOut} onClick={logout}>
                Sign Out from UniPilot
              </Button>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Tab 4: Security */}
      {activeTab === 'security' && (
        <div className="space-y-6 clay-reveal">
          <Card>
            <CardHeader>
              <CardTitle icon={ShieldCheck}>
                <h2 className="text-base font-extrabold text-clay-forest">Security Policies & Guardrails</h2>
                <p className="text-xs text-clay-olive">
                  Authentication, BYOK encryption, and data protection guarantees
                </p>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-3 text-xs text-clay-olive">
                <li className="clay-recessed-ivory p-3.5 flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-clay-terracotta flex-shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-clay-forest">AES-256-GCM Credential Encryption:</strong> BYOK API keys are encrypted at rest with a 256-bit master key held strictly outside the database.
                  </span>
                </li>
                <li className="clay-recessed-ivory p-3.5 flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-clay-terracotta flex-shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-clay-forest">Zero-Secret Frontend Exposure:</strong> Plaintext API keys and ciphertext payloads are never returned to client applications.
                  </span>
                </li>
                <li className="clay-recessed-ivory p-3.5 flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-clay-terracotta flex-shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-clay-forest">HTTP-only Cookie Session:</strong> Tokens are stored in browser HTTP-only cookies with SameSite protection.
                  </span>
                </li>
                <li className="clay-recessed-ivory p-3.5 flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-clay-terracotta flex-shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-clay-forest">Instant Token Revocation:</strong> Logout increments your user's <code className="bg-white/70 px-1.5 py-0.5 rounded font-mono text-clay-forest">tokenVersion</code> in MongoDB.
                  </span>
                </li>
              </ul>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}

export default SettingsPage;
