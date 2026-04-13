'use client';

import { useEffect, useCallback } from 'react';

export function useProactiveTracking() {
  // Rastreia quando um pet é cadastrado
  const trackPetCreated = useCallback(() => {
    const currentCount = parseInt(localStorage.getItem('pawsada_pets_count') || '0');
    localStorage.setItem('pawsada_pets_count', (currentCount + 1).toString());
    
    // Disparar evento customizado para o widget capturar
    window.dispatchEvent(new CustomEvent('pawsada:pet_created', {
      detail: { count: currentCount + 1 }
    }));
  }, []);

  // Rastreia quando uma reserva é criada
  const trackReservationCreated = useCallback(() => {
    const currentCount = parseInt(localStorage.getItem('pawsada_reservations_count') || '0');
    localStorage.setItem('pawsada_reservations_count', (currentCount + 1).toString());
    
    window.dispatchEvent(new CustomEvent('pawsada:reservation_created', {
      detail: { count: currentCount + 1 }
    }));
  }, []);

  // Rastreia quando um tutor é cadastrado
  const trackTutorCreated = useCallback(() => {
    const currentCount = parseInt(localStorage.getItem('pawsada_tutors_count') || '0');
    localStorage.setItem('pawsada_tutors_count', (currentCount + 1).toString());
    
    window.dispatchEvent(new CustomEvent('pawsada:tutor_created', {
      detail: { count: currentCount + 1 }
    }));
  }, []);

  // Inicializa tracking na primeira visita
  useEffect(() => {
    if (!localStorage.getItem('pawsada_tracking_initialized')) {
      localStorage.setItem('pawsada_tracking_initialized', 'true');
      localStorage.setItem('pawsada_pets_count', '0');
      localStorage.setItem('pawsada_reservations_count', '0');
      localStorage.setItem('pawsada_tutors_count', '0');
      
      if (!localStorage.getItem('pawsada_signup_date')) {
        localStorage.setItem('pawsada_signup_date', Date.now().toString());
      }
    }
  }, []);

  return {
    trackPetCreated,
    trackReservationCreated,
    trackTutorCreated,
  };
}

// Helper para obter estatísticas atuais
export function getTrackingStats() {
  if (typeof window === 'undefined') {
    return {
      pets: 0,
      reservations: 0,
      tutors: 0,
      visits: 0,
      daysSinceSignup: 0,
    };
  }

  const signupDate = parseInt(localStorage.getItem('pawsada_signup_date') || Date.now().toString());
  const daysSinceSignup = Math.floor((Date.now() - signupDate) / (1000 * 60 * 60 * 24));

  return {
    pets: parseInt(localStorage.getItem('pawsada_pets_count') || '0'),
    reservations: parseInt(localStorage.getItem('pawsada_reservations_count') || '0'),
    tutors: parseInt(localStorage.getItem('pawsada_tutors_count') || '0'),
    visits: parseInt(localStorage.getItem('pawsada_visits') || '0'),
    daysSinceSignup,
  };
}

// Helper para resetar tracking (útil para testes)
export function resetTracking() {
  if (typeof window === 'undefined') return;
  
  localStorage.removeItem('pawsada_tracking_initialized');
  localStorage.removeItem('pawsada_pets_count');
  localStorage.removeItem('pawsada_reservations_count');
  localStorage.removeItem('pawsada_tutors_count');
  localStorage.removeItem('pawsada_visits');
  localStorage.removeItem('pawsada_signup_date');
  localStorage.removeItem('pawsada_proactive_first-visit_shown');
  localStorage.removeItem('pawsada_proactive_five-pets_shown');
  localStorage.removeItem('pawsada_proactive_billing-help_shown');
}
