import { Component, ParentProps } from 'solid-js';
import { Router, Route } from '@solidjs/router';
import Navbar from './components/layout/Navbar';
import Footer from './components/layout/Footer';
import Home from './pages/Home';
import Schedule from './pages/Schedule';
import Teams from './pages/Teams';
import TeamDetail from './pages/TeamDetail';
import SignInPage from './pages/SignIn';
import SignUpPage from './pages/SignUp';

const Layout: Component<ParentProps> = (props) => {
    return (
        <div class="min-h-screen flex flex-col">
            <Navbar />
            <main class="flex-1">
                {props.children}
            </main>
            <Footer />
        </div>
    );
};

const App: Component = () => {
    return (
        <Router root={Layout}>
            <Route path="/" component={Home} />
            <Route path="/schedule" component={Schedule} />
            <Route path="/teams" component={Teams} />
            <Route path="/teams/:id" component={TeamDetail} />
            <Route path="/sign-in" component={SignInPage} />
            <Route path="/sign-up" component={SignUpPage} />
        </Router>
    );
};

export default App;
