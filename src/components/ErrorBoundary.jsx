import { Component } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

/**
 * Si una vista falla al renderizar, muestra un aviso en lugar de dejar la pantalla en blanco.
 * El menú lateral y la barra superior siguen funcionando.
 */
export default class ErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error('[SAT] Error en la vista:', error, info.componentStack);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="card mx-auto mt-10 max-w-lg p-8 text-center">
        <div className="mx-auto grid size-12 place-items-center rounded-2xl bg-red-50 text-red-600">
          <AlertTriangle className="size-6" />
        </div>
        <p className="mt-4 font-semibold">Algo salió mal al mostrar esta vista</p>
        <p className="mt-1 text-sm text-muted">{this.state.error.message}</p>
        <button onClick={() => this.setState({ error: null })} className="btn-primary mt-6">
          <RotateCcw className="size-4" /> Reintentar
        </button>
      </div>
    );
  }
}
