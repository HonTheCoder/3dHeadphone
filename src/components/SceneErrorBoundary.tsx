import { Component } from 'react'
import type { ReactNode } from 'react'

type Props = { children: ReactNode }
type State = { failed: boolean }

// WebGL problems should not blank the whole product journey.
export default class SceneErrorBoundary extends Component<Props, State> {
  state: State = { failed: false }

  static getDerivedStateFromError(): State { return { failed: true } }

  componentDidCatch(error: Error) { console.error('FORM/01 3D renderer unavailable:', error) }

  render() {
    if (this.state.failed) return (
      <div role="status" style={{height:'100%',display:'grid',placeContent:'center',gap:12,padding:24,textAlign:'center',color:'#f2eee7'}}>
        <strong>3D preview unavailable</strong>
        <span style={{fontSize:13,color:'#b8aaa0'}}>The product story and finish information remain available.</span>
        <button type="button" onClick={() => this.setState({failed:false})}
          style={{minHeight:44,border:'1px solid #ae8c72',background:'transparent',color:'#f2eee7',cursor:'pointer'}}>
          Try 3D again
        </button>
      </div>
    )
    return this.props.children
  }
}
