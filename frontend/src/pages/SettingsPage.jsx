import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Settings,
  User,
  Key,
  ShieldCheck,
  LogOut,
  CheckCircle2,
  Lock,
  Mail,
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
  Clock,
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
  Input,
  Spinner,
} from '../components/ui';
import * as llmService from '../services/llm.service';
import * as googleFlowService from '../services/googleFlow.service';

/**
 * Settings & Account Management page.
 * Provides student profile details, Bring-Your-Own-Key (BYOK) AI provider management,
 * and session security status.
 */
export function SettingsPage() {
  const { user, logout } = useAuth();
  const [activeTab, setActiveTab] = useState('profile');

  // BYOK State
  const [providers, setProviders] = useState([]);
  const [userConfigs, setUserConfigs] = useState([]);
  const [activeConfig, setActiveConfig] = useState(null);
  const [loadingByok, setLoadingByok] = useState(false);
  const [selectedProviderId, setSelectedProviderId] = useState('gemini');
  const [selectedModel, setSelectedModel] = useState('');
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [testing, setTesting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [feedback, setFeedback] = useState(null);

  // Google Flow State (Phase 3)
  const [googleFlowStatus, setGoogleFlowStatus] = useState(null);
  const [loadingGf, setLoadingGf] = useState(false);
  const [connectingGf, setConnectingGf] = useState(false);
  const [verifyingGf, setVerifyingGf] = useState(false);
  const [gfFeedback, setGfFeedback] = useState(null);
  const gfPollingTimerRef = useRef(null);
  const isPollingGfRef = useRef(false);

  const tabs = [
    { id: 'profile', label: 'Student Profile', icon: User },
    { id: 'byok', label: 'AI Model Keys (BYOK)', icon: Key },
    { id: 'googleFlow', label: 'Google Flow', icon: Sparkles },
    { id: 'security', label: 'Security & Session', icon: ShieldCheck },
  ];

  // Fetch BYOK data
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

      // Default selection to active provider if available, otherwise first configured provider, otherwise first in provider list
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

  // Stop Google Flow polling safely
  const stopGfPolling = useCallback(() => {
    if (gfPollingTimerRef.current) {
      clearInterval(gfPollingTimerRef.current);
      gfPollingTimerRef.current = null;
    }
    isPollingGfRef.current = false;
    setConnectingGf(false);
  }, []);

  // Load Google Flow status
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

  // Verify Google Flow connection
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

  // Initiate Google Flow manual login workflow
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
      const MAX_POLL_TIME_MS = 180000; // 3 minutes timeout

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
          // Keep polling through transient network glitches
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

  // Disconnect Google Flow session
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

  // Cancel active Google Flow connection attempt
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

  // When changing selected provider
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

  // Test connection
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

      // Refresh configs to update verified status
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

  // Save configuration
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

    try {
      const payload = {
        providerId: selectedProviderId,
        selectedModel: selectedModel || currentProvider.defaultModel,
        setActive: true,
      };

      if (apiKeyInput.trim()) {
        payload.apiKey = apiKeyInput.trim();
      }

      await llmService.saveUserConfig(payload);

      setApiKeyInput('');
      setFeedback({
        type: 'success',
        message: apiKeyInput.trim()
          ? `${currentProvider.name} API key encrypted and saved successfully.`
          : `${currentProvider.name} model selection updated to "${selectedModel || currentProvider.defaultModel}".`,
      });

      // Refresh configurations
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

  // Delete configuration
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

  // Set as active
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
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="bg-cloud-white rounded-xl border border-cloud-border p-6 shadow-sm">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-tangerine-50 flex items-center justify-center text-tangerine-600 flex-shrink-0">
            <Settings className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold text-cobalt-950 font-manrope">Settings & Preferences</h1>
              <Badge variant="tangerine">Account</Badge>
            </div>
            <p className="text-sm text-content-secondary mt-0.5 font-inter">
              Manage your profile, bring-your-own-key (BYOK) AI providers, and session security.
            </p>
          </div>
        </div>

        <div className="mt-6">
          <Tabs tabs={tabs} activeTab={activeTab} onChange={setActiveTab} />
        </div>
      </div>

      {/* Tab 1: Profile */}
      {activeTab === 'profile' && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle icon={User}>
                <h2 className="text-base font-semibold text-cobalt-950 font-manrope">Student Profile Information</h2>
                <p className="text-xs text-content-secondary font-inter">
                  Account details registered in the UniPilot database
                </p>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-3 bg-cloud-white rounded-lg border border-cloud-border">
                  <span className="text-xs text-content-secondary font-inter block">Full Name</span>
                  <span className="text-sm font-semibold text-cobalt-950 font-manrope">{user?.name || 'N/A'}</span>
                </div>
                <div className="p-3 bg-cloud-white rounded-lg border border-cloud-border">
                  <span className="text-xs text-content-secondary font-inter block">Email Address</span>
                  <span className="text-sm font-mono text-cobalt-950 font-mono">{user?.email || 'N/A'}</span>
                </div>
                <div className="p-3 bg-cloud-white rounded-lg border border-cloud-border">
                  <span className="text-xs text-content-secondary font-inter block">Account Status</span>
                  <span className="inline-flex items-center gap-1.5 mt-0.5">
                    <span className="w-2 h-2 rounded-full bg-tangerine-600" />
                    <span className="text-xs font-semibold text-tangerine-900 uppercase font-inter">
                      {user?.status || 'Active'}
                    </span>
                  </span>
                </div>
                <div className="p-3 bg-cloud-white rounded-lg border border-cloud-border">
                  <span className="text-xs text-content-secondary font-inter block">Student Tenancy ID</span>
                  <span className="text-xs font-mono text-cobalt-800 break-all">{user?.id || 'N/A'}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle icon={LogOut}>
                <h2 className="text-base font-semibold text-cobalt-950 font-manrope">Session Management</h2>
                <p className="text-xs text-content-secondary font-inter">
                  Sign out of your current session on this device
                </p>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-xs text-content-secondary mb-4 leading-relaxed">
                Signing out revokes your active token session and clears the secure authentication cookie.
              </p>
              <Button variant="danger" size="sm" icon={LogOut} onClick={logout}>
                Sign Out from UniPilot
              </Button>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Tab 2: BYOK AI Model Keys */}
      {activeTab === 'byok' && (
        <div className="space-y-6">
          {/* Informational Policy Banner */}
          <Alert variant="info" title="Mandatory Per-Student BYOK Architecture">
            UniPilot AI operates strictly with student-owned credentials. You bring your own API key
            from Google Gemini, Groq, OpenRouter, OpenAI, or Anthropic. Keys are encrypted at rest with
            server-side <strong>AES-256-GCM</strong> and never exposed to the browser.
          </Alert>

          {loadingByok ? (
            <div className="py-12 flex justify-center">
              <Spinner label="Loading provider configurations..." />
            </div>
          ) : (
            <>
              {/* Provider Selection Grid */}
              <div>
                <label className="block text-xs font-semibold text-cobalt-900 mb-2 font-inter">
                  Select AI Provider
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {providers.map((prov) => {
                    const isConfigured = userConfigs.some((c) => c.providerId === prov.id);
                    const isActive = activeConfig?.providerId === prov.id;
                    const isSelected = selectedProviderId === prov.id;

                    return (
                      <button
                        key={prov.id}
                        type="button"
                        onClick={() => handleSelectProvider(prov.id)}
                        className={`text-left p-4 rounded-xl border transition-all ${
                          isSelected
                            ? 'border-tangerine-600 bg-tangerine-50/40 shadow-sm ring-1 ring-tangerine-600'
                            : 'border-cloud-border bg-cloud-white hover:border-cobalt-400'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="text-sm font-bold text-cobalt-950 font-manrope">{prov.name}</span>
                          {isActive && (
                            <Badge variant="tangerine" className="flex items-center gap-1 font-inter">
                              <Zap className="w-2.5 h-2.5" /> Active
                            </Badge>
                          )}
                          {!isActive && isConfigured && <Badge variant="cobalt">Configured</Badge>}
                        </div>
                        <p className="text-xs text-content-secondary line-clamp-2 mb-2 font-inter">
                          {prov.description}
                        </p>
                        <div className="flex items-center justify-between text-[11px] text-cobalt-700 font-inter">
                          <span className="font-mono">{prov.defaultModel}</span>
                          <span className="text-tangerine-600 font-medium">{prov.badgeText}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Feedback Alert */}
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

              {/* Active Provider Configuration Box */}
              {currentProvider && (
                <Card>
                  <CardHeader>
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <h2 className="text-base font-bold text-cobalt-950 font-manrope">
                            Configure {currentProvider.name}
                          </h2>
                          {isActiveSelected ? (
                            <Badge variant="tangerine">Active Model</Badge>
                          ) : existingConfigForSelected ? (
                            <Badge variant="cobalt">Saved</Badge>
                          ) : (
                            <Badge variant="neutral">Not Configured</Badge>
                          )}
                        </div>
                        <p className="text-xs text-content-secondary mt-0.5 font-inter">
                          {currentProvider.description}
                        </p>
                      </div>

                      <a
                        href={currentProvider.docUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-tangerine-600 hover:text-tangerine-900 transition self-start sm:self-auto font-inter"
                      >
                        <span>Get API Key</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </CardHeader>

                  <CardContent>
                    {/* Existing Saved Status Banner */}
                    {existingConfigForSelected && (
                      <div className="mb-6 p-4 bg-cloud-white rounded-lg border border-cloud-border space-y-3">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                          <div>
                            <span className="text-content-secondary font-inter">Stored Credential: </span>
                            <span className="font-mono font-semibold text-cobalt-950">
                              {existingConfigForSelected.keyHint}
                            </span>
                            <span className="ml-2 text-content-secondary font-inter">(AES-256-GCM Encrypted)</span>
                          </div>
                          <div>
                            <span className="text-content-secondary font-inter">Connection Status: </span>
                            <Badge
                              variant={
                                existingConfigForSelected.connectionStatus === 'verified'
                                  ? 'tangerine'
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
                          <div className="text-[11px] text-content-secondary font-inter">
                            Last tested:{' '}
                            <span className="text-cobalt-900 font-medium">
                              {new Date(existingConfigForSelected.lastTestedAt).toLocaleString()}
                            </span>
                          </div>
                        )}

                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          <Button
                            variant="secondary"
                            size="sm"
                            loading={testing}
                            onClick={handleTestConnection}
                          >
                            <RefreshCw className={`w-3.5 h-3.5 mr-1 ${testing ? 'animate-spin' : ''}`} />
                            Test Saved Key
                          </Button>

                          {!isActiveSelected && (
                            <Button variant="outline" size="sm" onClick={handleSetActive}>
                              <Zap className="w-3.5 h-3.5 mr-1 text-tangerine-600" />
                              Set as Active Provider
                            </Button>
                          )}

                          <Button
                            variant="danger"
                            size="sm"
                            loading={deleting}
                            onClick={handleDeleteConfig}
                          >
                            <Trash2 className="w-3.5 h-3.5 mr-1" />
                            Delete Key
                          </Button>
                        </div>
                      </div>
                    )}

                    {/* Model Selection and Key Entry Form */}
                    <form onSubmit={handleSaveConfig} className="space-y-4">
                      {/* Model Selector */}
                      <div>
                        <label className="block text-xs font-semibold text-cobalt-900 mb-1.5 font-inter" htmlFor="model-select">
                          Model Identifier
                        </label>
                        <select
                          id="model-select"
                          value={selectedModel}
                          onChange={(e) => setSelectedModel(e.target.value)}
                          className="w-full px-3 py-2.5 text-xs bg-cloud-white border border-cloud-border rounded-lg text-content-primary focus:outline-none focus:ring-2 focus:ring-tangerine-600 focus:border-transparent transition"
                        >
                          {currentProvider.models.map((m) => (
                            <option key={m.id} value={m.id}>
                              {m.name} ({m.contextWindow}) – {m.id}
                            </option>
                          ))}
                        </select>
                        <p className="mt-1 text-[11px] text-content-secondary font-inter">
                          {currentProvider.models.find((m) => m.id === selectedModel)?.description}
                        </p>
                      </div>

                      {/* API Key Input */}
                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <label className="block text-xs font-semibold text-cobalt-900 font-inter" htmlFor="api-key-input">
                            {existingConfigForSelected ? 'Update Stored API Key (Optional)' : 'API Key Credential'}
                          </label>
                          <span className="text-[11px] text-content-secondary font-inter">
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
                                ? `•••••••••••••••• (Stored: ${existingConfigForSelected.keyHint})`
                                : `Paste your ${currentProvider.name} API key...`
                            }
                            className="w-full pl-3 pr-10 py-2.5 text-xs bg-cloud-white border border-cloud-border rounded-lg text-content-primary placeholder-cobalt-400 focus:outline-none focus:ring-2 focus:ring-tangerine-600 focus:border-transparent font-mono transition"
                          />
                          <button
                            type="button"
                            onClick={() => setShowKey(!showKey)}
                            className="absolute inset-y-0 right-0 pr-3 flex items-center text-cobalt-400 hover:text-cobalt-950 transition"
                            aria-label={showKey ? 'Hide API key' : 'Show API key'}
                          >
                            {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>

                      {/* Action Buttons */}
                      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-3 pt-2">
                        {apiKeyInput.trim() && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            loading={testing}
                            onClick={handleTestConnection}
                          >
                            <RefreshCw className={`w-3.5 h-3.5 mr-1 ${testing ? 'animate-spin' : ''}`} />
                            Test Key Before Saving
                          </Button>
                        )}

                        <Button
                          type="submit"
                          variant="primary"
                          size="sm"
                          loading={saving}
                          disabled={!apiKeyInput.trim() && !existingConfigForSelected}
                        >
                          {apiKeyInput.trim() ? (
                            <>
                              <Lock className="w-3.5 h-3.5 mr-1" />
                              Save & Encrypt Key
                            </>
                          ) : existingConfigForSelected ? (
                            <>
                              <Check className="w-3.5 h-3.5 mr-1" />
                              Update Model Selection
                            </>
                          ) : (
                            <>
                              <Lock className="w-3.5 h-3.5 mr-1" />
                              Save & Encrypt Key
                            </>
                          )}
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

      {/* Tab 3: Google Flow */}
      {activeTab === 'googleFlow' && (
        <div className="space-y-6">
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
                <Spinner size="lg" />
                <span className="ml-3 text-xs text-content-secondary font-inter">Loading Google Flow status...</span>
              </CardContent>
            </Card>
          ) : (
            <>
              {/* Main Status & Connection Card */}
              <Card>
                <CardHeader>
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <CardTitle icon={Sparkles}>
                      <div>
                        <h2 className="text-base font-semibold text-cobalt-950 font-manrope">
                          Google Flow Experimental AI Connection
                        </h2>
                        <p className="text-xs text-content-secondary font-inter">
                          Connect your personal Google account to power visual workflows and academic image generation.
                        </p>
                      </div>
                    </CardTitle>

                    {/* Status Badge */}
                    <div className="flex items-center gap-2">
                      {googleFlowStatus?.status === 'connected' && (
                        <Badge variant="success">
                          <CheckCircle2 className="w-3 h-3 mr-1" /> Connected
                        </Badge>
                      )}
                      {googleFlowStatus?.status === 'launching_browser' && (
                        <Badge variant="warning">
                          <Spinner size="xs" className="mr-1" /> Launching Browser...
                        </Badge>
                      )}
                      {(googleFlowStatus?.status === 'awaiting_manual_login' || googleFlowStatus?.status === 'connecting' || connectingGf) && (
                        <Badge variant="warning">
                          <Spinner size="xs" className="mr-1" /> Manual Sign-In...
                        </Badge>
                      )}
                      {googleFlowStatus?.status === 'verifying' && (
                        <Badge variant="warning">
                          <Spinner size="xs" className="mr-1" /> Verifying...
                        </Badge>
                      )}
                      {googleFlowStatus?.status === 'launch_failed' && (
                        <Badge variant="danger">
                          <AlertTriangle className="w-3 h-3 mr-1" /> Launch Failed
                        </Badge>
                      )}
                      {(googleFlowStatus?.status === 'authentication_failed' || googleFlowStatus?.status === 'error') && (
                        <Badge variant="danger">
                          <AlertTriangle className="w-3 h-3 mr-1" /> Authentication Failed
                        </Badge>
                      )}
                      {googleFlowStatus?.status === 'expired' && (
                        <Badge variant="danger">
                          <AlertTriangle className="w-3 h-3 mr-1" /> Session Expired
                        </Badge>
                      )}
                      {(!googleFlowStatus || googleFlowStatus?.status === 'disconnected') && !connectingGf && (
                        <Badge variant="neutral">
                          Disconnected
                        </Badge>
                      )}
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="space-y-6">
                  {/* State 1: Disconnected */}
                  {(!googleFlowStatus || googleFlowStatus?.status === 'disconnected') && !connectingGf && (
                    <div className="space-y-5">
                      <div className="bg-cloud-offWhite border border-cloud-border rounded-xl p-5">
                        <div className="flex items-start gap-3">
                          <div className="p-2.5 bg-cobalt-50 text-cobalt-700 rounded-lg">
                            <Globe className="w-5 h-5" />
                          </div>
                          <div>
                            <h3 className="text-sm font-semibold text-cobalt-950 font-manrope">
                              Manual Desktop Authentication
                            </h3>
                            <p className="text-xs text-content-secondary font-inter mt-1 leading-relaxed">
                              When you click <strong>Connect Google Account</strong>, an authentic Google Chrome window opens on your Windows desktop with an isolated student profile. You sign into your Google account directly and complete any Two-Step Verification (2FA) or security prompts yourself.
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-2">
                        <span className="text-xs text-content-secondary font-inter">
                          No Google account connected
                        </span>
                        <Button
                          variant="primary"
                          onClick={handleConnectGoogleFlow}
                          disabled={connectingGf}
                        >
                          <Sparkles className="w-4 h-4 mr-1.5" />
                          Connect Google Account
                        </Button>
                      </div>
                    </div>
                  )}

                  {/* State 2: Launching Browser */}
                  {googleFlowStatus?.status === 'launching_browser' && (
                    <div className="space-y-5">
                      <div className="bg-tangerine-50/60 border border-tangerine-200 rounded-xl p-6 text-center space-y-4">
                        <div className="inline-flex p-3 bg-white rounded-full shadow-sm text-tangerine-600 animate-pulse">
                          <Laptop className="w-6 h-6" />
                        </div>
                        <div>
                          <h3 className="text-sm font-bold text-cobalt-950 font-manrope">
                            Launching Google Chrome...
                          </h3>
                          <p className="text-xs text-content-secondary font-inter mt-1.5 max-w-lg mx-auto">
                            Starting your installed Google Chrome browser with a dedicated isolated profile.
                          </p>
                        </div>
                        <div className="flex items-center justify-center gap-2 text-xs text-tangerine-700 font-medium">
                          <Spinner size="sm" />
                          <span>Preparing browser process...</span>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* State 3: Awaiting Manual Login (in-progress) */}
                  {(googleFlowStatus?.status === 'awaiting_manual_login' || googleFlowStatus?.status === 'connecting' || connectingGf) && googleFlowStatus?.status !== 'launching_browser' && (
                    <div className="space-y-5">
                      <div className="bg-tangerine-50/60 border border-tangerine-200 rounded-xl p-6 text-center space-y-4">
                        <div className="inline-flex p-3 bg-white rounded-full shadow-sm text-tangerine-600 animate-pulse">
                          <Laptop className="w-6 h-6" />
                        </div>
                        <div>
                          <h3 className="text-sm font-bold text-cobalt-950 font-manrope">
                            Manual Sign-In in Progress
                          </h3>
                          <p className="text-xs text-content-secondary font-inter mt-1.5 max-w-lg mx-auto">
                            A Google Chrome window has opened on your Windows desktop. Please navigate to that window, sign into your Google account, and complete any Two-Step Verification (2FA) or security prompts.
                          </p>
                        </div>

                        <div className="flex items-center justify-center gap-2 text-xs text-tangerine-700 font-medium">
                          <Spinner size="sm" />
                          <span>Waiting for authentication completion (up to 3 minutes)...</span>
                        </div>

                        <div className="flex items-center justify-center gap-3 pt-2">
                          <Button
                            variant="primary"
                            size="sm"
                            loading={verifyingGf}
                            onClick={() => handleVerifyGoogleFlow(true)}
                          >
                            <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
                            Verify Connection Now
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={handleCancelGoogleFlow}
                          >
                            <XCircle className="w-3.5 h-3.5 mr-1" />
                            Cancel Authentication
                          </Button>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* State 4: Connected */}
                  {googleFlowStatus?.status === 'connected' && !connectingGf && (
                    <div className="space-y-5">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="p-4 bg-cloud-offWhite border border-cloud-border rounded-xl">
                          <span className="text-[11px] font-semibold text-content-secondary uppercase tracking-wider block mb-1">
                            Connected Account
                          </span>
                          <span className="text-xs font-semibold text-cobalt-950 font-mono">
                            {googleFlowStatus.accountEmail || 'Google User Session'}
                          </span>
                        </div>

                        <div className="p-4 bg-cloud-offWhite border border-cloud-border rounded-xl">
                          <span className="text-[11px] font-semibold text-content-secondary uppercase tracking-wider block mb-1">
                            Connected Since
                          </span>
                          <span className="text-xs text-cobalt-950 font-inter">
                            {googleFlowStatus.connectedAt ? new Date(googleFlowStatus.connectedAt).toLocaleString() : 'Active session'}
                          </span>
                        </div>

                        <div className="p-4 bg-cloud-offWhite border border-cloud-border rounded-xl">
                          <span className="text-[11px] font-semibold text-content-secondary uppercase tracking-wider block mb-1">
                            Last Verified
                          </span>
                          <span className="text-xs text-cobalt-950 font-inter">
                            {googleFlowStatus.lastVerifiedAt ? new Date(googleFlowStatus.lastVerifiedAt).toLocaleString() : 'Recently'}
                          </span>
                        </div>

                        <div className="p-4 bg-cloud-offWhite border border-cloud-border rounded-xl">
                          <span className="text-[11px] font-semibold text-content-secondary uppercase tracking-wider block mb-1">
                            Credential Security
                          </span>
                          <span className="text-xs text-tangerine-700 font-medium flex items-center gap-1.5">
                            <Lock className="w-3.5 h-3.5" />
                            Dedicated Isolated Profile
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-3 border-t border-cloud-border">
                        <span className="text-xs text-content-secondary font-inter">
                          Dedicated profile persists across restarts. No personal cookies accessed.
                        </span>
                        <div className="flex items-center gap-3">
                          <Button
                            variant="outline"
                            size="sm"
                            loading={verifyingGf}
                            onClick={() => handleVerifyGoogleFlow(true)}
                          >
                            <RefreshCw className={`w-3.5 h-3.5 mr-1 ${verifyingGf ? 'animate-spin' : ''}`} />
                            Re-verify Status
                          </Button>
                          <Button
                            variant="danger"
                            size="sm"
                            loading={loadingGf}
                            onClick={handleDisconnectGoogleFlow}
                          >
                            <LogOut className="w-3.5 h-3.5 mr-1" />
                            Disconnect Account
                          </Button>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* State 5: Launch Failed */}
                  {googleFlowStatus?.status === 'launch_failed' && !connectingGf && (
                    <div className="space-y-4">
                      <div className="p-4 bg-red-50/70 border border-red-200 rounded-xl">
                        <div className="flex items-start gap-3">
                          <AlertTriangle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                          <div>
                            <h3 className="text-xs font-semibold text-red-900 font-manrope">
                              Google Chrome Could Not Be Launched
                            </h3>
                            <p className="text-xs text-red-700 font-inter mt-1">
                              {googleFlowStatus.lastErrorCode === 'CHROME_NOT_FOUND'
                                ? 'Google Chrome executable was not found on your system. Please install Google Chrome to use Google Flow.'
                                : googleFlowStatus.lastErrorCode === 'PROCESS_EXITED_IMMEDIATELY'
                                ? 'The Google Chrome process terminated immediately upon startup. Stale lock files may have been cleared; please retry.'
                                : `Browser launch failed: ${googleFlowStatus.lastErrorCode || 'Unknown error'}. Please verify Chrome is installed and retry.`}
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="flex justify-end gap-3 pt-2">
                        <Button
                          variant="outline"
                          onClick={handleDisconnectGoogleFlow}
                        >
                          Reset
                        </Button>
                        <Button
                          variant="primary"
                          onClick={handleConnectGoogleFlow}
                        >
                          <RefreshCw className="w-4 h-4 mr-1.5" />
                          Retry Connection
                        </Button>
                      </div>
                    </div>
                  )}

                  {/* State 6: Authentication Failed */}
                  {(googleFlowStatus?.status === 'authentication_failed' || googleFlowStatus?.status === 'error') && !connectingGf && (
                    <div className="space-y-4">
                      <div className="p-4 bg-red-50/70 border border-red-200 rounded-xl">
                        <div className="flex items-start gap-3">
                          <ShieldAlert className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                          <div>
                            <h3 className="text-xs font-semibold text-red-900 font-manrope">
                              Authentication Did Not Complete
                            </h3>
                            <p className="text-xs text-red-700 font-inter mt-1">
                              {googleFlowStatus.lastErrorCode === 'TIMEOUT'
                                ? 'The authentication attempt timed out before Google sign-in was completed.'
                                : googleFlowStatus.lastErrorCode === 'USER_CANCELLED'
                                ? 'The authentication process was cancelled.'
                                : `Google sign-in could not be verified (${googleFlowStatus.lastErrorCode || 'INCOMPLETE'}). Please complete sign-in and click retry.`}
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="flex justify-end gap-3 pt-2">
                        <Button
                          variant="outline"
                          onClick={handleDisconnectGoogleFlow}
                        >
                          Reset
                        </Button>
                        <Button
                          variant="primary"
                          onClick={handleConnectGoogleFlow}
                        >
                          <RefreshCw className="w-4 h-4 mr-1.5" />
                          Retry Connection
                        </Button>
                      </div>
                    </div>
                  )}

                  {/* State 7: Expired */}
                  {googleFlowStatus?.status === 'expired' && !connectingGf && (
                    <div className="space-y-4">
                      <div className="p-4 bg-red-50/70 border border-red-200 rounded-xl">
                        <div className="flex items-start gap-3">
                          <AlertTriangle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                          <div>
                            <h3 className="text-xs font-semibold text-red-900 font-manrope">
                              Google Session Has Expired
                            </h3>
                            <p className="text-xs text-red-700 font-inter mt-1">
                              Google session cookies have expired or were invalidated. Please reconnect your account to continue using Google Flow features.
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="flex justify-end pt-2">
                        <Button
                          variant="primary"
                          onClick={handleConnectGoogleFlow}
                        >
                          <RefreshCw className="w-4 h-4 mr-1.5" />
                          Reconnect Google Account
                        </Button>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Security & Privacy Card */}
              <Card>
                <CardHeader>
                  <CardTitle icon={ShieldCheck}>
                    <h3 className="text-sm font-semibold text-cobalt-950 font-manrope">
                      Security & Privacy Architecture
                    </h3>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2.5 text-xs text-content-secondary font-inter">
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-tangerine-600 flex-shrink-0 mt-0.5" />
                      <span>
                        <strong>No Password Stored:</strong> UniPilot never asks for or stores your Google password. Authentication happens directly in Google's official sign-in page.
                      </span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-tangerine-600 flex-shrink-0 mt-0.5" />
                      <span>
                        <strong>Student-Controlled Verification:</strong> You complete all 2FA, passkeys, or CAPTCHA challenges yourself in the visible browser window.
                      </span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-tangerine-600 flex-shrink-0 mt-0.5" />
                      <span>
                        <strong>Encrypted Session Storage:</strong> Session cookies are encrypted using AES-256-GCM and stored only for your isolated student account.
                      </span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-tangerine-600 flex-shrink-0 mt-0.5" />
                      <span>
                        <strong>Instant Revocation:</strong> Clicking "Disconnect Account" immediately clears all stored session data from the server.
                      </span>
                    </li>
                  </ul>
                </CardContent>
              </Card>
            </>
          )}
        </div>
      )}

      {/* Tab 4: Security & Session */}
      {activeTab === 'security' && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle icon={ShieldCheck}>
                <h2 className="text-base font-semibold text-cobalt-950 font-manrope">Security Policies & Guardrails</h2>
                <p className="text-xs text-content-secondary font-inter">
                  Audited Phase 2 & Phase 4 authentication and data protection guarantees
                </p>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-3 text-xs text-content-secondary font-inter">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-tangerine-600 flex-shrink-0 mt-0.5" />
                  <span>
                    <strong>AES-256-GCM Credential Encryption:</strong> BYOK API keys are encrypted at rest with a 256-bit master key held strictly outside the database. Decryption is performed in memory only at the time of model execution.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-tangerine-600 flex-shrink-0 mt-0.5" />
                  <span>
                    <strong>Zero-Secret Frontend Exposure:</strong> Plaintext API keys and ciphertext payloads are never returned to client applications, eliminating client-side memory scraping.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-tangerine-600 flex-shrink-0 mt-0.5" />
                  <span>
                    <strong>Strict Per-Student Tenancy:</strong> Each authenticated student uses their own provider configuration. No shared developer keys or silent fallbacks exist.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-tangerine-600 flex-shrink-0 mt-0.5" />
                  <span>
                    <strong>HTTP-only Cookie Session:</strong> Tokens are stored in browser HTTP-only cookies with SameSite protection, eliminating XSS token theft.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-tangerine-600 flex-shrink-0 mt-0.5" />
                  <span>
                    <strong>Instant Token Revocation:</strong> Logout increments your user's <code className="bg-cloud-white px-1 py-0.5 rounded text-cobalt-900 font-mono">tokenVersion</code> in MongoDB, immediately invalidating any previous JWT tokens.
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
