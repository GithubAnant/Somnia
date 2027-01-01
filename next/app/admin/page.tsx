import {signedIn} from './auth';
import Dashboard from './Dashboard';
import SignIn from './SignIn';

export const dynamic = 'force-dynamic';
export const metadata = {title: 'Somnia admin', robots: {index: false, follow: false}};

export default async function Admin() {
  return await signedIn() ? <Dashboard /> : <SignIn />;
}
