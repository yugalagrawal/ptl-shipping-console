import { createContext, useContext, useState } from 'react'
import { CLIENT_PERMISSIONS, PARTNER_PERMISSIONS } from '../data/users.js'
import { effectiveFunctions, moduleKeysFromFunctions } from '../data/permissions.js'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)

  // LT Team users are permissioned at function level (roles + per-user
  // overrides, see data/permissions.js) — this collapses that down to the
  // flat module-key list every page already gates on via `can(key)`.
  function loginAsLtUser(ltUser) {
    const functions = effectiveFunctions(ltUser)
    setUser({
      persona: 'lt',
      ...ltUser,
      functions,
      permissions: moduleKeysFromFunctions(functions),
    })
  }

  function loginAsClient(clientUser) {
    // A brand-new client has to verify with GST/PAN before the portal unlocks.
    setUser({ persona: 'client', ...clientUser, verified: !clientUser.isNew, permissions: CLIENT_PERMISSIONS })
  }

  // Used by both portals' "verify your business" step.
  function verifyClient() {
    setUser((u) => (u ? { ...u, verified: true } : u))
  }

  function loginAsPartner(partnerUser) {
    setUser({ persona: 'partner', ...partnerUser, verified: !partnerUser.isNew, permissions: PARTNER_PERMISSIONS })
  }

  // Profile picture is held on the signed-in user (data URL) so every Avatar
  // for this login — My Profile, top bar — picks it up. Prototype: in-memory only.
  function setPhoto(photo) {
    setUser((u) => (u ? { ...u, photo } : u))
  }

  function logout() {
    setUser(null)
  }

  function can(key) {
    return !!user?.permissions?.includes(key)
  }

  function hasFunction(id) {
    return !!user?.functions?.includes(id)
  }

  return (
    <AuthContext.Provider value={{ user, loginAsLtUser, loginAsClient, loginAsPartner, verifyClient, logout, can, hasFunction, setPhoto }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
