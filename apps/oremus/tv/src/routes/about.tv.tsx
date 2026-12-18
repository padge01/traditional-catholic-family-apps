import { Redirect } from 'expo-router';

/** About lives on the website and phone; the TV has no About page, so its address opens Today. */
export default function TVAbout() {
	return <Redirect href="/" />;
}
