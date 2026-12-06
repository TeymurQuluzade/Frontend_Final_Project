import { useEffect } from 'react'
import { useGetMeQuery } from '../store/api/apiSlice'
import { useAppDispatch } from '../store/hooks'
import {
  setAuthInitialized,
  setCredentials,
} from '../store/slices/authSlice'

/**
 * Restores the session from the httpOnly auth cookie on first load.
 * The cookie is not readable from JavaScript, so /auth/me is the source of truth.
 */
const AuthBootstrap = () => {
  const dispatch = useAppDispatch()
  const { data, isSuccess, isError } = useGetMeQuery()

  useEffect(() => {
    if (isSuccess && data) {
      dispatch(setCredentials({ user: data }))
      return
    }

    if (isError) {
      dispatch(setAuthInitialized())
    }
  }, [data, dispatch, isError, isSuccess])

  return null
}

export default AuthBootstrap
