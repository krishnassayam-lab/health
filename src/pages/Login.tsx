import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { authAPI } from '../services/api';
import { User } from '../types';

interface Props {
  onLogin: (user: User, token: string) => void;
}

// MetaMask type declaration
interface EthereumProvider {
  request: (args: { method: string; params?: any[] }) => Promise<any>;
  on: (event: string, callback: (...args: any[]) => void) => void;
  removeListener: (event: string, callback: (...args: any[]) => void) => void;
  isMetaMask?: boolean;
  selectedAddress?: string;
  chainId?: string;
}

declare global {
  interface Window {
    ethereum?: EthereumProvider;
  }
}

const Login: React.FC<Props> = ({ onLogin }) => {
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [metaMaskLoading, setMetaMaskLoading] = useState(false);
  const [metaMaskError, setMetaMaskError] = useState('');
  const [metaMaskConnected, setMetaMaskConnected] = useState(false);
  const [walletAddress, setWalletAddress] = useState('');
  const [isMetaMaskInstalled, setIsMetaMaskInstalled] = useState(false);
  const [loginMethod, setLoginMethod] = useState<'traditional' | 'wallet'>('traditional');

  // Color Theme
  const theme = {
    primary: '#2563eb',
    secondary: '#059669',
    accent: '#7c3aed',
    background: '#f8fafc',
    surface: '#ffffff',
    text: '#1e293b',
    textLight: '#64748b',
    error: '#dc2626',
    success: '#059669',
    warning: '#d97706',
    border: '#e2e8f0'
  };

  useEffect(() => {
    checkMetaMaskInstallation();
  }, []);

  const checkMetaMaskInstallation = () => {
    const ethereum = window.ethereum;
    const isInstalled = !!(ethereum && ethereum.isMetaMask);
    setIsMetaMaskInstalled(isInstalled);
  };

  const connectMetaMask = async () => {
    setMetaMaskLoading(true);
    setMetaMaskError('');

    try {
      const ethereum = window.ethereum;
      
      if (!ethereum) {
        throw new Error('No Ethereum provider found. Please install MetaMask.');
      }

      if (!ethereum.isMetaMask) {
        throw new Error('Found Ethereum provider but it is not MetaMask.');
      }

      const accounts = await ethereum.request({
        method: 'eth_requestAccounts'
      });

      if (!accounts || accounts.length === 0) {
        throw new Error('No accounts found. Please unlock MetaMask or create an account.');
      }

      const address = accounts[0];
      setWalletAddress(address);
      setMetaMaskConnected(true);
      setMetaMaskError('');
      setLoginMethod('wallet');

    } catch (error: any) {
      if (error.code === 4001) {
        setMetaMaskError('Connection rejected by user. Please approve the connection in MetaMask.');
      } else if (error.code === -32002) {
        setMetaMaskError('MetaMask connection already pending. Please check your MetaMask extension.');
      } else {
        setMetaMaskError(error.message || 'Failed to connect to MetaMask.');
      }
    } finally {
      setMetaMaskLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
    if (error) setError('');
  };

  const handleTraditionalLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const response = await authAPI.login(formData.email, formData.password);
      
      if (response.data.success) {
        const { user, token } = response.data.data;
        onLogin(user, token);
      } else {
        setError((response.data as any).message || 'Login failed');
      }
    } catch (err: any) {
      console.error('Login error:', err);
      setError(err.response?.data?.message || err.message || 'Login failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  // removed unused wallet login helper (handleWalletLogin)

  // Alternative wallet login method that requires email
  const handleWalletLoginWithEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!metaMaskConnected) {
      setError('Please connect your MetaMask wallet first.');
      return;
    }

    if (!formData.email || !formData.password) {
      setError('Please enter both email and password for wallet verification.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const loginResponse = await authAPI.login(formData.email, formData.password);
      
      if (loginResponse.data.success) {
        const { user: loggedInUser, token } = loginResponse.data.data;
        
        // Verify wallet address matches
        if ((loggedInUser as any).walletAddress?.toLowerCase() === walletAddress.toLowerCase()) {
          onLogin(loggedInUser, token);
        } else {
          setError('Connected wallet does not match the registered wallet for this account. Please use the correct wallet or traditional login.');
        }
      } else {
        setError('Invalid email or password.');
      }
    } catch (err: any) {
      console.error('Wallet login error:', err);
      setError(err.response?.data?.message || err.message || 'Login failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (loginMethod === 'traditional') {
      await handleTraditionalLogin(e);
    } else {
      await handleWalletLoginWithEmail(e);
    }
  };

  const formatAddress = (address: string) => {
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  };

  const switchToTraditional = () => {
    setLoginMethod('traditional');
    setMetaMaskConnected(false);
    setWalletAddress('');
    setError('');
    setFormData({ email: '', password: '' });
  };

  const switchToWallet = () => {
    setLoginMethod('wallet');
    setError('');
    setFormData({ ...formData, email: '' }); // Clear email but keep password if any
  };

  return (
    <div style={{
      minHeight: '100vh',
      background: `linear-gradient(135deg, ${theme.background} 0%, #ffffff 100%)`,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '2rem 1rem',
      fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif"
    }}>
      <div style={{
        background: theme.surface,
        borderRadius: '20px',
        boxShadow: '0 20px 60px rgba(0, 0, 0, 0.1)',
        padding: '3rem',
        width: '100%',
        maxWidth: '440px',
        border: `1px solid ${theme.border}`
      }}>
        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: '2.5rem' }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: '1rem'
          }}>
            <div style={{
              width: '48px',
              height: '48px',
              background: `linear-gradient(135deg, ${theme.primary} 0%, ${theme.accent} 100%)`,
              borderRadius: '12px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginRight: '12px'
            }}>
              <span style={{ color: 'white', fontSize: '1.5rem', fontWeight: 'bold' }}>⚕️</span>
            </div>
            <h1 style={{
              margin: 0,
              fontSize: '1.75rem',
              fontWeight: '700',
              background: `linear-gradient(135deg, ${theme.primary} 0%, ${theme.accent} 100%)`,
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text'
            }}>
              HealthChain
            </h1>
          </div>
          <p style={{
            margin: 0,
            color: theme.textLight,
            fontSize: '1.1rem',
            fontWeight: '500'
          }}>
            Secure Medical Platform
          </p>
        </div>

        {/* Login Method Tabs */}
        <div style={{
          display: 'flex',
          background: theme.background,
          borderRadius: '12px',
          padding: '4px',
          marginBottom: '2rem'
        }}>
          <button
            onClick={switchToTraditional}
            style={{
              flex: 1,
              padding: '0.75rem 1rem',
              background: loginMethod === 'traditional' ? theme.surface : 'transparent',
              border: 'none',
              borderRadius: '8px',
              cursor: 'pointer',
              fontWeight: '600',
              color: loginMethod === 'traditional' ? theme.primary : theme.textLight,
              transition: 'all 0.2s ease',
              boxShadow: loginMethod === 'traditional' ? '0 2px 8px rgba(0, 0, 0, 0.1)' : 'none'
            }}
          >
            <span style={{ marginRight: '0.5rem' }}>🔐</span>
            Email Login
          </button>
          <button
            onClick={switchToWallet}
            style={{
              flex: 1,
              padding: '0.75rem 1rem',
              background: loginMethod === 'wallet' ? theme.surface : 'transparent',
              border: 'none',
              borderRadius: '8px',
              cursor: 'pointer',
              fontWeight: '600',
              color: loginMethod === 'wallet' ? theme.primary : theme.textLight,
              transition: 'all 0.2s ease',
              boxShadow: loginMethod === 'wallet' ? '0 2px 8px rgba(0, 0, 0, 0.1)' : 'none'
            }}
          >
            <span style={{ marginRight: '0.5rem' }}>🦊</span>
            Wallet Login
          </button>
        </div>

        {/* Traditional Login Form */}
        {loginMethod === 'traditional' && (
          <form onSubmit={handleSubmit}>
            <div style={{ display: 'grid', gap: '1.5rem' }}>
              <div>
                <label style={{
                  display: 'block',
                  marginBottom: '0.5rem',
                  fontWeight: '600',
                  color: theme.text,
                  fontSize: '0.9rem'
                }}>
                  Email Address
                </label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  required
                  disabled={loading}
                  style={{
                    width: '100%',
                    padding: '0.875rem 1rem',
                    border: `1px solid ${theme.border}`,
                    borderRadius: '8px',
                    fontSize: '1rem',
                    transition: 'all 0.2s ease',
                    background: theme.surface
                  }}
                  onFocus={(e) => {
                    e.target.style.borderColor = theme.primary;
                    e.target.style.boxShadow = `0 0 0 3px ${theme.primary}20`;
                  }}
                  onBlur={(e) => {
                    e.target.style.borderColor = theme.border;
                    e.target.style.boxShadow = 'none';
                  }}
                />
              </div>

              <div>
                <label style={{
                  display: 'block',
                  marginBottom: '0.5rem',
                  fontWeight: '600',
                  color: theme.text,
                  fontSize: '0.9rem'
                }}>
                  Password
                </label>
                <input
                  type="password"
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  required
                  disabled={loading}
                  style={{
                    width: '100%',
                    padding: '0.875rem 1rem',
                    border: `1px solid ${theme.border}`,
                    borderRadius: '8px',
                    fontSize: '1rem',
                    transition: 'all 0.2s ease',
                    background: theme.surface
                  }}
                  onFocus={(e) => {
                    e.target.style.borderColor = theme.primary;
                    e.target.style.boxShadow = `0 0 0 3px ${theme.primary}20`;
                  }}
                  onBlur={(e) => {
                    e.target.style.borderColor = theme.border;
                    e.target.style.boxShadow = 'none';
                  }}
                />
              </div>
            </div>

            {error && (
              <div style={{
                marginTop: '1.5rem',
                padding: '1rem',
                background: `${theme.error}10`,
                border: `1px solid ${theme.error}20`,
                borderRadius: '8px',
                color: theme.error,
                fontSize: '0.9rem'
              }}>
                {error}
              </div>
            )}

            <button 
              type="submit" 
              disabled={loading}
              style={{
                width: '100%',
                padding: '1rem 2rem',
                background: `linear-gradient(135deg, ${theme.primary} 0%, ${theme.accent} 100%)`,
                color: 'white',
                border: 'none',
                borderRadius: '12px',
                cursor: 'pointer',
                fontWeight: '600',
                fontSize: '1rem',
                marginTop: '2rem',
                transition: 'all 0.2s ease',
                boxShadow: `0 4px 14px 0 ${theme.primary}30`
              }}
              onMouseEnter={(e) => {
                if (!loading) {
                  e.currentTarget.style.transform = 'translateY(-2px)';
                  e.currentTarget.style.boxShadow = `0 6px 20px 0 ${theme.primary}40`;
                }
              }}
              onMouseLeave={(e) => {
                if (!loading) {
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = `0 4px 14px 0 ${theme.primary}30`;
                }
              }}
            >
              {loading ? (
                <>
                  <div style={{
                    width: '16px',
                    height: '16px',
                    border: '2px solid transparent',
                    borderTop: '2px solid white',
                    borderRadius: '50%',
                    animation: 'spin 1s linear infinite',
                    display: 'inline-block',
                    marginRight: '0.5rem'
                  }} />
                  Signing In...
                </>
              ) : (
                'Sign In to Account'
              )}
            </button>
          </form>
        )}

        {/* Wallet Login */}
        {loginMethod === 'wallet' && (
          <div>
            {!metaMaskConnected ? (
              <div style={{
                background: theme.background,
                borderRadius: '16px',
                padding: '2rem',
                border: `1px solid ${theme.border}`,
                textAlign: 'center'
              }}>
                <div style={{
                  width: '80px',
                  height: '80px',
                  background: `linear-gradient(135deg, ${theme.warning}20 0%, ${theme.warning}40 100%)`,
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  margin: '0 auto 1.5rem',
                  border: `2px solid ${theme.warning}30`
                }}>
                  <span style={{ fontSize: '2rem' }}>🦊</span>
                </div>
                
                <h3 style={{
                  margin: '0 0 1rem 0',
                  fontSize: '1.3rem',
                  fontWeight: '600',
                  color: theme.text
                }}>
                  Connect Your Wallet
                </h3>
                
                <p style={{
                  margin: '0 0 2rem 0',
                  color: theme.textLight,
                  fontSize: '1rem',
                  lineHeight: '1.6'
                }}>
                  Connect your MetaMask wallet to sign in securely with blockchain verification.
                </p>

                {!isMetaMaskInstalled ? (
                  <a
                    href="https://metamask.io/download.html"
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      padding: '1rem 2rem',
                      background: theme.warning,
                      color: 'white',
                      border: 'none',
                      borderRadius: '12px',
                      cursor: 'pointer',
                      fontWeight: '600',
                      fontSize: '1rem',
                      textDecoration: 'none',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '0.75rem',
                      transition: 'all 0.2s ease',
                      boxShadow: `0 4px 14px 0 ${theme.warning}30`
                    }}
                  >
                    <span>🦊</span>
                    Install MetaMask
                  </a>
                ) : (
                  <button
                    onClick={connectMetaMask}
                    disabled={metaMaskLoading}
                    style={{
                      padding: '1rem 2rem',
                      background: `linear-gradient(135deg, ${theme.primary} 0%, ${theme.accent} 100%)`,
                      color: 'white',
                      border: 'none',
                      borderRadius: '12px',
                      cursor: 'pointer',
                      fontWeight: '600',
                      fontSize: '1rem',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '0.75rem',
                      transition: 'all 0.2s ease',
                      boxShadow: `0 4px 14px 0 ${theme.primary}30`,
                      minWidth: '200px'
                    }}
                  >
                    {metaMaskLoading ? (
                      <>
                        <div style={{
                          width: '16px',
                          height: '16px',
                          border: '2px solid transparent',
                          borderTop: '2px solid white',
                          borderRadius: '50%',
                          animation: 'spin 1s linear infinite'
                        }} />
                        Connecting...
                      </>
                    ) : (
                      <>
                        <span>🔗</span>
                        Connect Wallet
                      </>
                    )}
                  </button>
                )}

                {metaMaskError && (
                  <div style={{
                    marginTop: '1.5rem',
                    padding: '1rem',
                    background: `${theme.error}10`,
                    border: `1px solid ${theme.error}20`,
                    borderRadius: '8px',
                    color: theme.error,
                    fontSize: '0.9rem'
                  }}>
                    <strong>Connection Error:</strong> {metaMaskError}
                  </div>
                )}
              </div>
            ) : (
              <form onSubmit={handleSubmit}>
                {/* Wallet Connected Banner */}
                <div style={{
                  background: `${theme.success}10`,
                  border: `1px solid ${theme.success}20`,
                  borderRadius: '12px',
                  padding: '1rem 1.5rem',
                  marginBottom: '2rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '1rem'
                }}>
                  <div style={{
                    width: '40px',
                    height: '40px',
                    background: theme.success,
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'white',
                    fontSize: '1.2rem'
                  }}>
                    ✓
                  </div>
                  <div>
                    <p style={{ margin: 0, fontWeight: '600', color: theme.success }}>
                      Wallet Connected
                    </p>
                    <p style={{ margin: 0, fontSize: '0.9rem', color: theme.textLight }}>
                      {formatAddress(walletAddress)}
                    </p>
                  </div>
                </div>

                <div style={{ display: 'grid', gap: '1.5rem' }}>
                  <div>
                    <label style={{
                      display: 'block',
                      marginBottom: '0.5rem',
                      fontWeight: '600',
                      color: theme.text,
                      fontSize: '0.9rem'
                    }}>
                      Email Address
                    </label>
                    <input
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleChange}
                      placeholder="Enter your registered email"
                      required
                      disabled={loading}
                      style={{
                        width: '100%',
                        padding: '0.875rem 1rem',
                        border: `1px solid ${theme.border}`,
                        borderRadius: '8px',
                        fontSize: '1rem',
                        transition: 'all 0.2s ease',
                        background: theme.surface
                      }}
                    />
                  </div>

                  <div>
                    <label style={{
                      display: 'block',
                      marginBottom: '0.5rem',
                      fontWeight: '600',
                      color: theme.text,
                      fontSize: '0.9rem'
                    }}>
                      Password
                    </label>
                    <input
                      type="password"
                      name="password"
                      value={formData.password}
                      onChange={handleChange}
                      placeholder="Enter your password"
                      required
                      disabled={loading}
                      style={{
                        width: '100%',
                        padding: '0.875rem 1rem',
                        border: `1px solid ${theme.border}`,
                        borderRadius: '8px',
                        fontSize: '1rem',
                        transition: 'all 0.2s ease',
                        background: theme.surface
                      }}
                    />
                  </div>
                </div>

                <div style={{
                  background: `${theme.primary}10`,
                  border: `1px solid ${theme.primary}20`,
                  borderRadius: '8px',
                  padding: '1rem',
                  margin: '1.5rem 0',
                  fontSize: '0.875rem',
                  color: theme.text
                }}>
                  <strong>How it works:</strong> We'll verify your email and password, then check if your connected wallet matches the one registered to your account.
                </div>

                {error && (
                  <div style={{
                    marginTop: '1rem',
                    padding: '1rem',
                    background: `${theme.error}10`,
                    border: `1px solid ${theme.error}20`,
                    borderRadius: '8px',
                    color: theme.error,
                    fontSize: '0.9rem'
                  }}>
                    {error}
                  </div>
                )}

                <button 
                  type="submit" 
                  disabled={loading || !formData.email || !formData.password}
                  style={{
                    width: '100%',
                    padding: '1rem 2rem',
                    background: `linear-gradient(135deg, ${theme.primary} 0%, ${theme.accent} 100%)`,
                    color: 'white',
                    border: 'none',
                    borderRadius: '12px',
                    cursor: 'pointer',
                    fontWeight: '600',
                    fontSize: '1rem',
                    marginTop: '1rem',
                    transition: 'all 0.2s ease',
                    boxShadow: `0 4px 14px 0 ${theme.primary}30`
                  }}
                >
                  {loading ? (
                    <>
                      <div style={{
                        width: '16px',
                        height: '16px',
                        border: '2px solid transparent',
                        borderTop: '2px solid white',
                        borderRadius: '50%',
                        animation: 'spin 1s linear infinite',
                        display: 'inline-block',
                        marginRight: '0.5rem'
                      }} />
                      Verifying Wallet...
                    </>
                  ) : (
                    'Sign In with Wallet'
                  )}
                </button>
              </form>
            )}
          </div>
        )}

        {/* Footer Links */}
        <div style={{
          textAlign: 'center',
          marginTop: '2rem',
          paddingTop: '2rem',
          borderTop: `1px solid ${theme.border}`
        }}>
          <p style={{
            margin: 0,
            color: theme.textLight,
            fontSize: '0.9rem'
          }}>
            Don't have an account?{' '}
            <Link 
              to="/register" 
              style={{
                color: theme.primary,
                fontWeight: '600',
                textDecoration: 'none'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.textDecoration = 'underline';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.textDecoration = 'none';
              }}
            >
              Create account
            </Link>
          </p>
        </div>
      </div>

      <style>
        {`
          @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
          }
        `}
      </style>
    </div>
  );
};

export default Login;