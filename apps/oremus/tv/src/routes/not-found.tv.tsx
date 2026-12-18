import { Redirect } from 'expo-router';

/** A link from outside to a page the TV does not have opens Today. */
export default function NotFound() {
	return <Redirect href="/" />;
}
