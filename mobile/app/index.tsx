import { Redirect } from 'expo-router';
import React from 'react';
import { useAuth } from '../services/authContext';

export default function IndexRoute() {
  const { user } = useAuth();
  return <Redirect href={user ? '/(app)' : '/(auth)/login'} />;
}
