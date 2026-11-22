const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

async function request(path, options = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    credentials: 'include',
    ...options,
    headers: { 'Content-Type': 'application/json', ...options.headers },
  });
  if (response.status === 204) return null;
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.error || 'Não foi possível concluir a operação.');
  return payload;
}

export const authApi = {
  login: (username, password) => request('/auth/login', { method: 'POST', body: JSON.stringify({ username, password }) }),
  me: () => request('/auth/me'),
  logout: () => request('/auth/logout', { method: 'POST' }),
};

export const alunosApi = {
  list: (q = '', page = 1) => request(`/alunos?q=${encodeURIComponent(q)}&page=${page}`),
  options: () => request('/alunos/opcoes-formulario'),
  get: (codigo) => request(`/alunos/${codigo}`),
  create: (data) => request('/alunos', { method: 'POST', body: JSON.stringify(data) }),
  update: (codigo, data) => request(`/alunos/${codigo}`, { method: 'PUT', body: JSON.stringify(data) }),
  remove: (codigo) => request(`/alunos/${codigo}`, { method: 'DELETE' }),
};

export const clientesApi = {
  list: (q = '', page = 1) => request(`/clientes?q=${encodeURIComponent(q)}&page=${page}`),
  get: (codigo) => request(`/clientes/${codigo}`),
  create: (data) => request('/clientes', { method: 'POST', body: JSON.stringify(data) }),
  update: (codigo, data) => request(`/clientes/${codigo}`, { method: 'PUT', body: JSON.stringify(data) }),
  remove: (codigo) => request(`/clientes/${codigo}`, { method: 'DELETE' }),
};


export const escolasApi = {
  list: (q = '', page = 1) => request(`/escolas?q=${encodeURIComponent(q)}&page=${page}`),
  get: (codigo) => request(`/escolas/${codigo}`),
  create: (data) => request('/escolas', { method: 'POST', body: JSON.stringify(data) }),
  update: (codigo, data) => request(`/escolas/${codigo}`, { method: 'PUT', body: JSON.stringify(data) }),
  remove: (codigo) => request(`/escolas/${codigo}`, { method: 'DELETE' }),
};

export const motoristasApi = {
  list: (q = '', page = 1) => request(`/motoristas?q=${encodeURIComponent(q)}&page=${page}`),
  get: (id) => request(`/motoristas/${id}`),
  create: (data) => request('/motoristas', { method: 'POST', body: JSON.stringify(data) }),
  update: (id, data) => request(`/motoristas/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  remove: (id) => request(`/motoristas/${id}`, { method: 'DELETE' }),
};

export const veiculosApi = {
  list: (q = '', page = 1) => request(`/veiculos?q=${encodeURIComponent(q)}&page=${page}`),
  get: (codigo) => request(`/veiculos/${codigo}`),
  create: (data) => request('/veiculos', { method: 'POST', body: JSON.stringify(data) }),
  update: (codigo, data) => request(`/veiculos/${codigo}`, { method: 'PUT', body: JSON.stringify(data) }),
  remove: (codigo) => request(`/veiculos/${codigo}`, { method: 'DELETE' }),
};


export const produtosApi = {
  list: (q = '', tipo = 'P') => request(`/produtos?q=${encodeURIComponent(q)}&tipo=${encodeURIComponent(tipo)}`),
  get: (codigo) => request(`/produtos/${codigo}`),
  create: (data) => request('/produtos', { method: 'POST', body: JSON.stringify(data) }),
  update: (codigo, data) => request(`/produtos/${codigo}`, { method: 'PUT', body: JSON.stringify(data) }),
  remove: (codigo) => request(`/produtos/${codigo}`, { method: 'DELETE' }),
  usage: (codigo) => request(`/produtos/${codigo}/vinculos`),
};

export const viagensApi = {
  list: (params = {}) => {
    const query = new URLSearchParams();
    if (params.q) query.set('q', params.q);
    if (params.inicio) query.set('inicio', params.inicio);
    if (params.fim) query.set('fim', params.fim);
    return request(`/viagens?${query.toString()}`);
  },
  options: () => request('/viagens/opcoes-formulario'),
  get: (codigo) => request(`/viagens/${codigo}`),
  create: (data) => request('/viagens', { method: 'POST', body: JSON.stringify(data) }),
  update: (codigo, data) => request(`/viagens/${codigo}`, { method: 'PUT', body: JSON.stringify(data) }),
  remove: (codigo) => request(`/viagens/${codigo}`, { method: 'DELETE' }),
};


export const abastecimentosApi = {
  list: (params = {}) => {
    const query = new URLSearchParams();
    for (const key of ['q', 'veiculo', 'inicio', 'fim']) if (params[key]) query.set(key, params[key]);
    return request(`/abastecimentos?${query.toString()}`);
  },
  options: (veiculo = '') => request(`/abastecimentos/opcoes-formulario${veiculo ? `?veiculo=${encodeURIComponent(veiculo)}` : ''}`),
  defaults: () => request('/abastecimentos/padroes'),
  get: (id) => request(`/abastecimentos/${id}`),
  create: (data) => request('/abastecimentos', { method: 'POST', body: JSON.stringify(data) }),
  update: (id, data) => request(`/abastecimentos/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  remove: (id) => request(`/abastecimentos/${id}`, { method: 'DELETE' }),
};


export const servicosApi = {
  list: (params = {}) => {
    const query = new URLSearchParams();
    for (const key of ['q', 'veiculo', 'situacao', 'inicio', 'fim']) if (params[key]) query.set(key, params[key]);
    return request(`/servicos?${query.toString()}`);
  },
  options: () => request('/servicos/opcoes-formulario'),
  defaults: () => request('/servicos/padroes'),
  get: (id) => request(`/servicos/${id}`),
  create: (data) => request('/servicos', { method: 'POST', body: JSON.stringify(data) }),
  update: (id, data) => request(`/servicos/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  remove: (id) => request(`/servicos/${id}`, { method: 'DELETE' }),
};


export const estoqueApi = {
  dashboard: (q = '') => request(`/estoque/dashboard?q=${encodeURIComponent(q)}`),
  movements: (params = {}) => {
    const query = new URLSearchParams();
    for (const key of ['q', 'tipo']) if (params[key]) query.set(key, params[key]);
    return request(`/estoque/movimentos?${query.toString()}`);
  },
  options: () => request('/estoque/opcoes-formulario'),
  createMovement: (data) => request('/estoque/movimentos', { method: 'POST', body: JSON.stringify(data) }),
  getConfig: (codigo) => request(`/estoque/produto/${codigo}/configuracao`),
  saveConfig: (codigo, data) => request(`/estoque/produto/${codigo}/configuracao`, { method: 'PUT', body: JSON.stringify(data) }),
};

export const credoresApi = {
  list: (q = '') => request(`/credores?q=${encodeURIComponent(q)}`),
  nextCode: () => request('/credores/proximo-codigo'),
  get: (conta) => request(`/credores/${conta}`),
  create: (data) => request('/credores', { method: 'POST', body: JSON.stringify(data) }),
  update: (conta, data) => request(`/credores/${conta}`, { method: 'PUT', body: JSON.stringify(data) }),
  remove: (conta) => request(`/credores/${conta}`, { method: 'DELETE' }),
};


export const contasPagarApi = {
  list: (params = {}) => {
    const query = new URLSearchParams();
    for (const key of ['q', 'conta', 'status']) if (params[key]) query.set(key, params[key]);
    return request(`/contas-pagar?${query.toString()}`);
  },
  get: (id) => request(`/contas-pagar/${id}`),
  create: (conta, data) => request(`/contas-pagar/credor/${conta}`, { method: 'POST', body: JSON.stringify(data) }),
  update: (id, data) => request(`/contas-pagar/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  remove: (id) => request(`/contas-pagar/${id}`, { method: 'DELETE' }),
};


export const contasReceberApi = {
  list: (params = {}) => {
    const query = new URLSearchParams();
    for (const key of ['q', 'tipo', 'status']) if (params[key]) query.set(key, params[key]);
    return request(`/contas-receber?${query.toString()}`);
  },
  options: () => request('/contas-receber/opcoes-formulario'),
  get: (id) => request(`/contas-receber/${id}`),
  create: (data) => request('/contas-receber', { method: 'POST', body: JSON.stringify(data) }),
  update: (id, data) => request(`/contas-receber/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  remove: (id) => request(`/contas-receber/${id}`, { method: 'DELETE' }),
};


export const boletosApi = {
  list: (params = {}) => {
    const query = new URLSearchParams();
    for (const key of ['q', 'aluno']) if (params[key]) query.set(key, params[key]);
    return request(`/boletos?${query.toString()}`);
  },
  addTitle: (tituloId) => request(`/boletos/titulo/${tituloId}/adicionar`, { method: 'POST' }),
  addAll: (alunoCodigo) => request(`/boletos/aluno/${alunoCodigo}/adicionar-todos`, { method: 'POST' }),
  remove: (id) => request(`/boletos/${id}`, { method: 'DELETE' }),
  clear: () => request('/boletos/limpar', { method: 'DELETE' }),
  printQueue: () => request('/boletos/imprimir'),
  searchTitle: (params = {}) => {
    const query = new URLSearchParams();
    for (const key of ['doc', 'aluno']) if (params[key]) query.set(key, params[key]);
    return request(`/boletos/baixa?${query.toString()}`);
  },
  confirmPayment: (id) => request(`/boletos/baixa/${id}/confirmar`, { method: 'POST' }),
};


export const empresaApi = {
  get: () => request('/empresa'),
  save: (data) => request('/empresa', { method: 'PUT', body: JSON.stringify(data) }),
};


export const relatoriosApi = {
  operacional: (params = {}) => {
    const query = new URLSearchParams();
    for (const key of ['inicio', 'fim', 'veiculo']) if (params[key]) query.set(key, params[key]);
    return request(`/relatorios/operacional?${query.toString()}`);
  },
  csvUrl: (params = {}) => {
    const query = new URLSearchParams();
    for (const key of ['inicio', 'fim', 'veiculo']) if (params[key]) query.set(key, params[key]);
    return `${API_URL}/relatorios/operacional.csv?${query.toString()}`;
  },
};
