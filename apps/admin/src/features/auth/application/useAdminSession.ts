import { useEffect, useState } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { firestore } from '../../../core/firebase/firebaseConfig';
import { observeAuth, loadUserProfile, type AdminSession } from '../data/authRepository';

type SessionState =
  | { status: 'loading'; session: null; message?: string }
  | { status: 'signed_out'; session: null; message?: string }
  | { status: 'forbidden'; session: null; message: string }
  | { status: 'signed_in'; session: AdminSession; message?: string };

export function useAdminSession(): SessionState {
  const [state, setState] = useState<SessionState>({ status: 'loading', session: null });

  useEffect(() => {
    return observeAuth(async (firebaseUser) => {
      if (!firebaseUser) {
        setState({ status: 'signed_out', session: null });
        return;
      }

      try {
        const profile = await loadUserProfile(firebaseUser.uid);
        if (!profile || profile.role !== 'admin') {
          setState({
            status: 'forbidden',
            session: null,
            message: 'Seu usuario nao possui permissao administrativa.',
          });
          return;
        }
        setState({ status: 'signed_in', session: { firebaseUser, profile } });
      } catch (error) {
        setState({
          status: 'forbidden',
          session: null,
          message: error instanceof Error ? error.message : 'Erro ao validar permissao.',
        });
      }
    });
  }, []);

  const uid = state.session?.firebaseUser.uid;
  useEffect(() => {
    if (!uid) return;
    return onSnapshot(doc(firestore, 'users', uid), (snapshot) => {
      const data = snapshot.data();
      if (!data) return;
      setState((current) => {
        if (current.status !== 'signed_in' || current.session.firebaseUser.uid !== uid) return current;
        const name = typeof data.name === 'string' ? data.name : current.session.profile.name;
        const photoUrl = typeof data.photoUrl === 'string' ? data.photoUrl : current.session.profile.photoUrl;
        if (name === current.session.profile.name && photoUrl === current.session.profile.photoUrl) return current;
        return { ...current, session: { ...current.session, profile: { ...current.session.profile, name, photoUrl } } };
      });
    }, (error) => console.warn('Nao foi possivel atualizar o perfil da sessao.', error));
  }, [uid]);

  return state;
}
