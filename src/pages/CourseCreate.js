import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { Save, Key } from 'lucide-react';
import './CourseCreate.css';

const CourseCreate = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    titulo: '',
    descripcion: '',
    imagen_portada: '',
    id_categoria: '',
    precio: 0,
    estado: 'activo'
  });
  const [categorias, setCategorias] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchCats = async () => {
      const { data } = await supabase.from('categorias').select('*');
      if (data) setCategorias(data);
    };
    fetchCats();
  }, []);

  const getCategoryImage = (categoryName, titulo = '') => {
    const term = `${categoryName || ''} ${titulo || ''}`.toLowerCase();
    
    if (term.includes('tecnología') || term.includes('programación') || term.includes('software') || term.includes('informática') || term.includes('react') || term.includes('web')) {
      return 'https://images.unsplash.com/photo-1461749280684-dccba630e2f6?auto=format&fit=crop&w=600&q=80';
    }
    if (term.includes('matemática') || term.includes('cálculo') || term.includes('álgebra') || term.includes('geometría') || term.includes('física')) {
      return 'https://images.unsplash.com/photo-1596495578065-6e0763fa1178?auto=format&fit=crop&w=600&q=80';
    }
    if (term.includes('ciencia') || term.includes('química') || term.includes('biología') || term.includes('laboratorio')) {
      return 'https://images.unsplash.com/photo-1532094349884-543bc11b234d?auto=format&fit=crop&w=600&q=80';
    }
    if (term.includes('arte') || term.includes('diseño') || term.includes('dibujo') || term.includes('pintura') || term.includes('creatividad')) {
      return 'https://images.unsplash.com/photo-1513364776144-60967b0f800f?auto=format&fit=crop&w=600&q=80';
    }
    if (term.includes('idioma') || term.includes('inglés') || term.includes('francés') || term.includes('español') || term.includes('lenguaje')) {
      return 'https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?auto=format&fit=crop&w=600&q=80';
    }
    if (term.includes('historia') || term.includes('geografía') || term.includes('sociales') || term.includes('filosofía')) {
      return 'https://images.unsplash.com/photo-1461360228754-6e81c478b882?auto=format&fit=crop&w=600&q=80';
    }
    if (term.includes('música') || term.includes('canto') || term.includes('guitarra') || term.includes('piano') || term.includes('instrumento')) {
      return 'https://images.unsplash.com/photo-1511379938547-c1f69419868d?auto=format&fit=crop&w=600&q=80';
    }
    if (term.includes('negocio') || term.includes('emprendimiento') || term.includes('finanzas') || term.includes('economía') || term.includes('marketing')) {
      return 'https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?auto=format&fit=crop&w=600&q=80';
    }
    if (term.includes('deporte') || term.includes('educación física') || term.includes('salud') || term.includes('entrenamiento')) {
      return 'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?auto=format&fit=crop&w=600&q=80';
    }
    
    // Default fallback - a high-quality, formal educational image
    return 'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=600&q=80';
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    const newFormData = { ...formData, [name]: value };

    // Automatically update the image if category or title changes
    if (name === 'id_categoria' || name === 'titulo') {
      const activeCategoryId = name === 'id_categoria' ? value : formData.id_categoria;
      const activeTitle = name === 'titulo' ? value : formData.titulo;
      
      const selectedCat = categorias.find(c => c.id === activeCategoryId);
      const catName = selectedCat ? selectedCat.nombre_categoria : '';
      
      newFormData.imagen_portada = getCategoryImage(catName, activeTitle);
    }
    
    setFormData(newFormData);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    const { data, error } = await supabase.from('cursos').insert([{
      ...formData,
      id_autor: user.id
    }]).select();

    setLoading(false);
    if (!error && data) {
      navigate('/cursos');
    } else {
      alert("Error al crear curso: " + error?.message);
    }
  };

  return (
    <div className="course-create-page animation-slide-up">
      <div className="page-header-internal">
        <h1>Crear Nuevo Curso</h1>
        <p>Configura los detalles principales de tu nuevo espacio educativo.</p>
      </div>

      <form className="glass-panel form-layout" onSubmit={handleSubmit}>
        <div className="form-group">
          <label>Título del Curso</label>
          <input name="titulo" value={formData.titulo} onChange={handleChange} required placeholder="Ej: Introducción a React" />
        </div>

        <div className="form-group">
          <label>Descripción</label>
          <textarea name="descripcion" value={formData.descripcion} onChange={handleChange} rows={4} required></textarea>
        </div>

        <div className="form-group">
          <label>Categoría</label>
          <select name="id_categoria" value={formData.id_categoria} onChange={handleChange} required>
            <option value="">Selecciona...</option>
            {categorias.map(c => <option key={c.id} value={c.id}>{c.nombre_categoria}</option>)}
          </select>
        </div>

        {formData.imagen_portada && (
          <div className="form-group">
            <label>Vista Previa de Portada (Automática por Categoría)</label>
            <img src={formData.imagen_portada} alt="Preview" style={{ width: '100%', height: '200px', objectFit: 'cover', borderRadius: '8px' }} />
          </div>
        )}

        <div className="form-actions">
          <button type="button" className="btn-secondary" onClick={() => navigate('/cursos')}>Cancelar</button>
          <button type="submit" className="btn-primary" disabled={loading}>
            <Save size={20} /> Guardar Curso
          </button>
        </div>
      </form>
    </div>
  );
};

export default CourseCreate;
