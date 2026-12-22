// 还没有内容时的占位：不放假文章
export default function LifeEmpty({ line }: { line: string }) {
  return (
    <div className="life-empty">
      <p className="life-empty-en">Nothing here yet.</p>
      <p className="life-empty-zh">{line}</p>
    </div>
  );
}
