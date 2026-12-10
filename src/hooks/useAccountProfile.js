import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { updateProfile } from '../store/authSlice';

// Profile settings form: the fields, the save status from the store, and a submit handler.
export default function useAccountProfile() {
  const dispatch = useDispatch();
  const user = useSelector((state) => state.auth.user);
  const saving = useSelector((state) => state.auth.profileSaving);
  const saved = useSelector((state) => state.auth.profileSaved);
  const error = useSelector((state) => state.auth.profileError);

  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [password, setPassword] = useState('');

  // Refill name and email whenever the stored user changes (it loads after the page, and a
  // save returns a new one). Adjusted while rendering, as React recommends, instead of in an effect.
  const [syncedUser, setSyncedUser] = useState(user);
  if (user !== syncedUser) {
    setSyncedUser(user);
    if (user) {
      setName(user.name || '');
      setEmail(user.email || '');
    }
  }

  const save = (e) => {
    e.preventDefault();
    // A blank password means "keep the current one"
    dispatch(updateProfile({ name, email, password: password || undefined }));
    setPassword('');
  };

  return { name, setName, email, setEmail, password, setPassword, save, saving, saved, error };
}
