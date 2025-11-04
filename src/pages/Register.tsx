import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { authAPI } from '../services/api';
import { User } from '../types';

interface Props {
  onRegister: (user: User, token: string) => void;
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

const Register: React.FC<Props> = ({ onRegister }) => {
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    confirmPassword: '',
    role: 'patient',
    firstName: '',
    lastName: '',
    specialization: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [metaMaskLoading, setMetaMaskLoading] = useState(false);
  const [metaMaskError, setMetaMaskError] = useState('');
  const [metaMaskConnected, setMetaMaskConnected] = useState(false);
  const [walletAddress, setWalletAddress] = useState('');
  const [isMetaMaskInstalled, setIsMetaMaskInstalled] = useState(false);
  const [currentStep, setCurrentStep] = useState(1);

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
    
    if (isInstalled) {
      checkExistingConnection();
    }
  };

  const checkExistingConnection = async () => {
    try {
      const accounts = await window.ethereum?.request({ method: 'eth_accounts' });
      if (accounts && accounts.length > 0) {
        setWalletAddress(accounts[0]);
        setMetaMaskConnected(true);
        setCurrentStep(2);
      }
    } catch (error) {
      console.log('No existing MetaMask connection');
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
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
      setIsMetaMaskInstalled(true);
      setCurrentStep(2);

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    if (!metaMaskConnected) {
      setError('Please connect your MetaMask wallet to continue.');
      setLoading(false);
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match');
      setLoading(false);
      return;
    }

    if (!formData.firstName || !formData.lastName) {
      setError('First name and last name are required');
      setLoading(false);
      return;
    }

    if (formData.role === 'doctor' && !formData.specialization) {
      setError('Specialization is required for doctors');
      setLoading(false);
      return;
    }

    try {
      // Prepare registration data with wallet address
      const registrationData: any = {
        email: formData.email,
        password: formData.password,
        role: formData.role,
        walletAddress: walletAddress, // Add wallet address to registration
        userData: {
          // Common fields for both roles
          firstName: formData.firstName,
          lastName: formData.lastName,
          // Role-specific data will be added below
        }
      };

      // Add role-specific data
      if (formData.role === 'patient') {
        registrationData.userData = {
          ...registrationData.userData,
          personalInfo: {
            firstName: formData.firstName,
            lastName: formData.lastName,
            dateOfBirth: '',
            gender: 'Male',
            phone: '',
            address: {
              street: '',
              city: '',
              state: '',
              zipCode: ''
            }
          },
          medicalHistory: {
            bloodGroup: '',
            allergies: [],
            currentMedications: [],
            pastConditions: [],
            surgeries: []
          },
          emergencyContact: {
            name: '',
            relationship: '',
            phone: ''
          }
        };
      } else if (formData.role === 'doctor') {
        registrationData.userData = {
          ...registrationData.userData,
          professionalInfo: {
            firstName: formData.firstName,
            lastName: formData.lastName,
            specialization: formData.specialization,
            qualifications: [],
            experience: 0,
            licenseNumber: ''
          },
          contactInfo: {
            phone: '',
            address: '',
            city: '',
            state: ''
          },
          availability: [],
          consultationFee: 0,
          bio: ''
        };
      }

      console.log('Sending registration data:', registrationData);

      const response = await authAPI.register(registrationData);
      const { user, token } = response.data.data;
      onRegister(user, token);
    } catch (err: any) {
      console.error('Registration error:', err);
      setError(err.response?.data?.message || err.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  const formatAddress = (address: string) => {
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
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
        maxWidth: '480px',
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

        {/* Progress Steps */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '2.5rem',
          position: 'relative'
        }}>
          <div style={{
            position: 'absolute',
            top: '50%',
            left: '20%',
            right: '20%',
            height: '2px',
            background: theme.border,
            transform: 'translateY(-50%)',
            zIndex: 1
          }} />
          {[1, 2].map((step) => (
            <div key={step} style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              zIndex: 2
            }}>
              <div style={{
                width: '40px',
                height: '40px',
                borderRadius: '50%',
                background: currentStep >= step ? theme.primary : theme.background,
                border: `2px solid ${currentStep >= step ? theme.primary : theme.border}`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: currentStep >= step ? 'white' : theme.textLight,
                fontWeight: '600',
                fontSize: '0.9rem',
                marginBottom: '0.5rem'
              }}>
                {currentStep > step ? '✓' : step}
              </div>
              <span style={{
                fontSize: '0.875rem',
                fontWeight: '500',
                color: currentStep >= step ? theme.primary : theme.textLight
              }}>
                {step === 1 ? 'Connect Wallet' : 'Create Account'}
              </span>
            </div>
          ))}
        </div>

        {/* Step 1: MetaMask Connection */}
        {currentStep === 1 && (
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
              fontSize: '1.4rem',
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
              Secure your medical identity with blockchain technology. Your wallet address will be stored securely with your account.
            </p>

            {!isMetaMaskInstalled ? (
              <div>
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
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = 'translateY(-2px)';
                    e.currentTarget.style.boxShadow = `0 6px 20px 0 ${theme.warning}40`;
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = 'translateY(0)';
                    e.currentTarget.style.boxShadow = `0 4px 14px 0 ${theme.warning}30`;
                  }}
                >
                  <span>🦊</span>
                  Install MetaMask
                </a>
              </div>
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
                onMouseEnter={(e) => {
                  if (!metaMaskLoading) {
                    e.currentTarget.style.transform = 'translateY(-2px)';
                    e.currentTarget.style.boxShadow = `0 6px 20px 0 ${theme.primary}40`;
                  }
                }}
                onMouseLeave={(e) => {
                  if (!metaMaskLoading) {
                    e.currentTarget.style.transform = 'translateY(0)';
                    e.currentTarget.style.boxShadow = `0 4px 14px 0 ${theme.primary}30`;
                  }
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
                <strong>Connection Required:</strong> {metaMaskError}
              </div>
            )}
          </div>
        )}

        {/* Step 2: Registration Form */}
        {currentStep === 2 && (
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
                <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.8rem', color: theme.textLight }}>
                  This address will be linked to your account
                </p>
              </div>
            </div>

            <div style={{ display: 'grid', gap: '1.5rem' }}>
              {/* Email & Role */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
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
                    Role
                  </label>
                  <select 
                    name="role" 
                    value={formData.role} 
                    onChange={handleChange}
                    style={{
                      width: '100%',
                      padding: '0.875rem 1rem',
                      border: `1px solid ${theme.border}`,
                      borderRadius: '8px',
                      fontSize: '1rem',
                      background: theme.surface,
                      cursor: 'pointer'
                    }}
                  >
                    <option value="patient">Patient</option>
                    <option value="doctor">Doctor</option>
                  </select>
                </div>
              </div>

              {/* Name Fields */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <label style={{
                    display: 'block',
                    marginBottom: '0.5rem',
                    fontWeight: '600',
                    color: theme.text,
                    fontSize: '0.9rem'
                  }}>
                    First Name
                  </label>
                  <input
                    type="text"
                    name="firstName"
                    value={formData.firstName}
                    onChange={handleChange}
                    required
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
                    Last Name
                  </label>
                  <input
                    type="text"
                    name="lastName"
                    value={formData.lastName}
                    onChange={handleChange}
                    required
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

              {/* Specialization for Doctors */}
              {formData.role === 'doctor' && (
                <div>
                  <label style={{
                    display: 'block',
                    marginBottom: '0.5rem',
                    fontWeight: '600',
                    color: theme.text,
                    fontSize: '0.9rem'
                  }}>
                    Specialization
                  </label>
                  <input
                    type="text"
                    name="specialization"
                    value={formData.specialization}
                    onChange={handleChange}
                    placeholder="e.g., Cardiology, Neurology"
                    required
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
              )}

              {/* Password Fields */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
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
                    minLength={6}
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
                    Confirm Password
                  </label>
                  <input
                    type="password"
                    name="confirmPassword"
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    required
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
                  Creating Account...
                </>
              ) : (
                'Create Secure Account'
              )}
            </button>
          </form>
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
            Already have an account?{' '}
            <Link 
              to="/login" 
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
              Sign in here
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

export default Register;