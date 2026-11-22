import { Component, ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'

// 데이터 한 칸이 잘못 와도 하얀 화면이 되지 않게 (11/23)
class Guard extends Component<{ children: ReactNode }, { err: string | null; n: number }> {
  state = { err: null as string | null, n: 0 }
  static getDerivedStateFromError(e: any) { return { err: String((e && e.message) || e) } }
  render() {
    if (!this.state.err) return this.props.children
    return (
      <div style={{ padding: '72px 20px', fontFamily: 'system-ui, sans-serif', color: '#1C1630', lineHeight: 1.6 }}>
        <h2 style={{ fontSize: 20, margin: '0 0 8px' }}>화면을 그리다 문제가 생겼어요</h2>
        <p style={{ margin: '0 0 16px', color: '#4A473F' }}>오늘 들어온 기록 중 하나가 형식이 맞지 않아요. 비서실이 다음 근무 때 고칩니다.</p>
        <button onClick={() => location.reload()} style={{ padding: '12px 18px', borderRadius: 999, border: 0, background: '#1C1630', color: '#fff', fontWeight: 800, fontSize: 15 }}>다시 열기</button>
        <p style={{ marginTop: 16 }}><a href="office.html" style={{ color: '#7C5CFF', fontWeight: 700 }}>비서실 화면으로 가기 ›</a></p>
        <p style={{ fontSize: 11, color: '#999', marginTop: 24 }}>{this.state.err}</p>
      </div>
    )
  }
}
createRoot(document.getElementById('root')!).render(<Guard><App /></Guard>)
