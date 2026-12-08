import { createContext, useState } from 'react';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [customer, setCustomer] = useState(function () {
    const saved = localStorage.getItem('swiftparcel_customer');
    return saved ? JSON.parse(saved) : null;
  });

  const [token, setToken] = useState(function () {
    return localStorage.getItem('swiftparcel_token') || '';
  });

  const [role, setRole] = useState(function () {
    return localStorage.getItem('swiftparcel_role') || '';
  });

  function login(customerData, jwtToken) {
    setCustomer(customerData);
    setToken(jwtToken);
    setRole(customerData.role || 'customer');

    localStorage.setItem('swiftparcel_customer', JSON.stringify(customerData));
    localStorage.setItem('swiftparcel_token', jwtToken);
    localStorage.setItem('swiftparcel_role', customerData.role || 'customer');
  }

  function logout() {
    setCustomer(null);
    setToken('');
    setRole('');

    localStorage.removeItem('swiftparcel_customer');
    localStorage.removeItem('swiftparcel_token');
    localStorage.removeItem('swiftparcel_role');
  }

  return (
    <AuthContext.Provider value={{ customer, token, role, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
