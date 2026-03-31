import { Component, ParentProps, Show } from 'solid-js';
import { Router, Route } from '@solidjs/router';
import Navbar from './components/layout/Navbar';
import Footer from './components/layout/Footer';
import Home from './pages/Home';
import Schedule from './pages/Schedule';
import Teams from './pages/Teams';
import TeamDetail from './pages/TeamDetail';
import Profile from './pages/Profile';
import Admin from './pages/Admin';
import { AuthProvider, useAuth } from './store/auth';
import CompleteProfileModal from './components/ui/CompleteProfileModal';
import LoadingOverlay from './components/ui/LoadingOverlay';

const Layout: Component<ParentProps> = (props) => {
    const auth = useAuth();

    return (
        <div class="min-h-screen flex flex-col" style="background: linear-gradient(160deg, #0a1628 0%, #0d1b2e 40%, #0a1628 100%); color: #f1f5f9;">
            <Navbar />
            <main class="flex-1">
                {props.children}
            </main>
            <Footer />
            <Show when={auth.isAuthenticated() && !auth.isUserProfileComplete(auth.user())}>
                <CompleteProfileModal />
            </Show>
            <Show when={auth.isAuthLoading()}>
                <LoadingOverlay />
            </Show>
        </div>
    );
};

const App: Component = () => {
    return (
        <AuthProvider>
            <Router root={Layout}>
                <Route path="/" component={Home} />
                <Route path="/schedule" component={Schedule} />
                <Route path="/teams" component={Teams} />
                <Route path="/teams/:id" component={TeamDetail} />
                <Route path="/profile" component={Profile} />
                <Route path="/admin" component={Admin} />
            </Router>
        </AuthProvider>
    );
};

export default App;
