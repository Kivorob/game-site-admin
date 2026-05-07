import { Link, useNavigate, useParams } from 'react-router-dom';
import { BlogArticleForm } from '../components/BlogArticleForm';
import { createBlogArticle } from '../api/blog';

export function BlogCreate() {
  const { code } = useParams<{ code?: string }>();
  const locale = code ?? 'en';
  const base = code ? `/locale/${code}` : '/locale/en';
  const navigate = useNavigate();

  return (
    <>
      <div className="page-header">
        <div>
          <Link to={`${base}/blog`} className="breadcrumb">← Блог</Link>
          <h1 className="page-title">Новая статья</h1>
        </div>
      </div>
      <BlogArticleForm
        initial={{ status: 'draft', articleBody: { blocks: [] } }}
        submitLabel="Создать статью"
        onSubmit={async (payload) => {
          const created = await createBlogArticle(locale, payload);
          navigate(`${base}/blog/${encodeURIComponent(created.slug)}`, { replace: true });
        }}
      />
    </>
  );
}
