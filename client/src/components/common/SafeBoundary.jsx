import { Component } from 'react';

/**
 * A small, silent safety net for one part of a page (for example a map).
 * If that part crashes, it shows `fallback` instead (or nothing), so the rest
 * of the page keeps working. It tries again when `resetKey` changes.
 */
class SafeBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { failed: false };
  }

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error) {
    console.warn(`PawConnect: ${this.props.name || 'a section'} failed and was replaced.`, error);
    this.props.onError?.(error);
  }

  componentDidUpdate(prevProps) {
    if (this.state.failed && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ failed: false });
    }
  }

  render() {
    if (this.state.failed) return this.props.fallback ?? null;
    return this.props.children;
  }
}

export default SafeBoundary;
