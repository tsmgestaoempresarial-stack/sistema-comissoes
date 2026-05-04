import React, { useState, useMemo, useRef, useEffect } from 'react';
import { 
  UploadCloud, FileText, TrendingUp, DollarSign, Users, 
  Wrench, AlertCircle, Lock, LayoutDashboard, 
  Trash2, ShieldAlert, Award, Receipt, CalendarDays, Clock, Download,
  Loader2, Cloud, RefreshCw, Database,
  LogOut, Key, UserCircle, UserPlus, Trash, Settings, AlertTriangle, Edit, Sparkles, Lightbulb, MessageSquareQuote,
  Search, Package, Trophy, Tag, BarChart2, Hash, Printer, FileSpreadsheet, Briefcase, HandCoins, Menu, X, ChevronLeft, ChevronRight
} from 'lucide-react';
import { initializeApp } from 'firebase/app';
import { getAuth, signInWithCustomToken, signInAnonymously, onAuthStateChanged } from 'firebase/auth';
import { getFirestore, collection, doc, setDoc, onSnapshot, deleteDoc, addDoc, updateDoc } from 'firebase/firestore';

const firebaseConfig = typeof __firebase_config !== 'undefined' ? JSON.parse(__firebase_config) : {};
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const appId = typeof __app_id !== 'undefined' ? __app_id : 'default-app-id';

// ==========================================
// TELA DE LOGIN
// ==========================================
const LoginScreen = ({ onLogin, dbUsers }) => {
  const [nome, setNome] = useState('');
  const [senha, setSenha] = useState('');
  const [loginError, setLoginError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    
    // Bypass padrão de Admin caso não exista nenhum usuário cadastrado
    if (nome.toLowerCase() === 'admin' && senha === 'admin') {
      onLogin({ id: 'master', nome: 'Administrador Master', role: 'admin' });
      return;
    }

    const foundUser = dbUsers.find(
      u => u.nome.toLowerCase() === nome.toLowerCase().trim() && u.senha === senha
    );

    if (foundUser) {
      onLogin(foundUser);
    } else {
      setLoginError('Usuário ou senha incorretos.');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="bg-white max-w-md w-full rounded-3xl shadow-xl border border-slate-100 p-8">
        <div className="text-center mb-8">
          <div className="bg-blue-50 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
            <Lock className="w-8 h-8 text-blue-600" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900">Acesso ao Sistema</h1>
          <p className="text-slate-500 mt-2">Entre com seu usuário e senha</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Usuário de Acesso</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <UserCircle className="h-5 w-5 text-slate-400" />
              </div>
              <input
                type="text"
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                className="block w-full pl-10 pr-3 py-3 border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                placeholder="Ex: Pedro"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Senha</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Key className="h-5 w-5 text-slate-400" />
              </div>
              <input
                type="password"
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                className="block w-full pl-10 pr-3 py-3 border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                placeholder="Sua senha"
                required
              />
            </div>
            {loginError && <p className="text-red-500 text-xs mt-2 font-medium flex items-center gap-1"><AlertCircle className="w-3 h-3"/> {loginError}</p>}
          </div>

          <button
            type="submit"
            className="w-full py-3.5 px-4 border border-transparent rounded-xl shadow-sm text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 transition-colors mt-2"
          >
            Entrar no Sistema
          </button>
        </form>
      </div>
    </div>
  );
};

// ==========================================
// APLICATIVO PRINCIPAL
// ==========================================
export default function App() {
  const [rawData, setRawData] = useState([]);
  const [dbUsers, setDbUsers] = useState([]);
  
  const [user, setUser] = useState(null); 
  const [userProfile, setUserProfile] = useState(null); 
  
  const [error, setError] = useState('');
  const [dbStatus, setDbStatus] = useState('conectando'); 
  const [activeTab, setActiveTab] = useState('equipe'); // 'equipe', 'evolucao', 'relatorios', 'extrato', 'admin', 'usuarios', 'configuracoes'
  const [timeFilter, setTimeFilter] = useState('diario');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false); 
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const fileInputRef = useRef(null);

  // Estados Form de Cadastro & Edição
  const [novoUsuario, setNovoUsuario] = useState({ nome: '', senha: '', role: 'vendedor', linkedName: '' });
  const [editingUserId, setEditingUserId] = useState(null);

  // Estados Form Exclusão Base
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [confirmDeleteText, setConfirmDeleteText] = useState('');

  // Estados dos Relatórios Gerais
  const [searchOs, setSearchOs] = useState('');
  const [sortProductsBy, setSortProductsBy] = useState('qtd'); // 'qtd' | 'valor'
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);

  // Estados do Extrato Individual
  const [extratoRole, setExtratoRole] = useState('vendedor'); // 'vendedor' | 'mecanico'
  const [extratoName, setExtratoName] = useState('');

  const isAdmin = userProfile?.role === 'admin';
  const isVendedor = userProfile?.role === 'vendedor';
  const isMecanico = userProfile?.role === 'mecanico';
  const myLinkedName = userProfile?.linkedName?.toLowerCase() || userProfile?.nome?.toLowerCase();

  const uploadedFiles = useMemo(() => Array.from(new Set(rawData.map(r => r.arquivo))), [rawData]);
  const nomesNoSistema = useMemo(() => {
    const nomes = new Set([...rawData.map(r => r.vendedor), ...rawData.map(r => r.mecanico)]);
    return Array.from(nomes).filter(n => n && n !== 'Desconhecido').sort();
  }, [rawData]);

  const nomesPendentes = useMemo(() => {
    return nomesNoSistema.filter(nomePlanilha => 
      !dbUsers.some(u => 
        (u.linkedName && u.linkedName.toLowerCase() === nomePlanilha.toLowerCase()) || 
        (!u.linkedName && u.nome.toLowerCase() === nomePlanilha.toLowerCase())
      )
    );
  }, [nomesNoSistema, dbUsers]);

  // 1. Inicia Autenticação Firebase
  useEffect(() => {
    const initAuth = async () => {
      if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
        await signInWithCustomToken(auth, __initial_auth_token);
      } else {
        await signInAnonymously(auth);
      }
    };
    initAuth();
    const unsubscribe = onAuthStateChanged(auth, setUser);
    return () => unsubscribe();
  }, []);

  // 2. Sincroniza Usuários Cadastrados
  useEffect(() => {
    if (!user) return;
    const colRef = collection(db, 'artifacts', appId, 'public', 'data', 'usuarios');
    const unsubscribe = onSnapshot(colRef, (snapshot) => {
      const usersData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setDbUsers(usersData);
    });
    return () => unsubscribe();
  }, [user]);

  // 3. Sincroniza Vendas em Tempo Real
  useEffect(() => {
    if (!user) {
      setDbStatus('conectando');
      return;
    }
    const colRef = collection(db, 'artifacts', appId, 'public', 'data', 'vendas');
    const unsubscribe = onSnapshot(colRef, (snapshot) => {
      const data = snapshot.docs.map(doc => ({
        ...doc.data(),
        dateObj: new Date(doc.data().dateObj),
        descricoes: doc.data().descricoes || [] 
      }));
      setRawData(data);
      setDbStatus('sincronizado');
    }, (error) => {
      console.error("Erro no Firestore:", error);
      setError("Erro ao sincronizar com a nuvem.");
      setDbStatus('erro');
    });
    return () => unsubscribe();
  }, [user]);

  // ==========================================
  // FUNÇÕES DE USUÁRIO E BANCO DE DADOS
  // ==========================================
  const handleAddOrEditUser = async (e) => {
    e.preventDefault();
    if (!novoUsuario.nome || !novoUsuario.senha) return;
    setDbStatus('salvando');
    try {
      const dataToSave = {
        nome: novoUsuario.nome.trim(),
        senha: novoUsuario.senha,
        role: novoUsuario.role,
        linkedName: novoUsuario.role === 'admin' ? '' : (novoUsuario.linkedName ? novoUsuario.linkedName.trim() : novoUsuario.nome.trim())
      };

      if (editingUserId) {
        const docRef = doc(db, 'artifacts', appId, 'public', 'data', 'usuarios', editingUserId);
        await updateDoc(docRef, dataToSave);
        setEditingUserId(null);
      } else {
        const colRef = collection(db, 'artifacts', appId, 'public', 'data', 'usuarios');
        await addDoc(colRef, dataToSave);
      }
      setNovoUsuario({ nome: '', senha: '', role: 'vendedor', linkedName: '' });
    } catch (err) {
      setError("Erro ao salvar usuário.");
    }
    setDbStatus('sincronizado');
  };

  const handleEditClick = (u) => {
    setNovoUsuario({
      nome: u.nome,
      senha: u.senha,
      role: u.role,
      linkedName: u.linkedName || ''
    });
    setEditingUserId(u.id);
  };

  const cancelEdit = () => {
    setNovoUsuario({ nome: '', senha: '', role: 'vendedor', linkedName: '' });
    setEditingUserId(null);
  };

  const handleDeleteUser = async (id) => {
    if(!window.confirm("Remover este usuário?")) return;
    setDbStatus('salvando');
    try {
      await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'usuarios', id));
    } catch(err) {
      setError("Erro ao remover usuário.");
    }
    setDbStatus('sincronizado');
  };

  const CUSTO_OPERACIONAL_POR_OS = 80.00;

  const clearData = async () => {
    if (!auth.currentUser) return;
    setDbStatus('salvando');
    try {
      const deletePromises = rawData.map(item => {
        const safeId = String(item.id).replace(/[\/\\?%*:|"<>]/g, '-');
        const docRef = doc(db, 'artifacts', appId, 'public', 'data', 'vendas', safeId);
        return deleteDoc(docRef);
      });
      await Promise.all(deletePromises);
      
      setShowClearConfirm(false);
      setConfirmDeleteText('');
      setError('');
      setDbStatus('sincronizado');
    } catch (err) {
      console.error(err);
      setError("Erro crítico ao limpar dados.");
      setDbStatus('erro');
    }
  };

  const parseCurrency = (str) => {
    if (!str) return 0;
    const cleaned = String(str).replace(/"/g, '').trim();
    if (cleaned === '' || cleaned === '-') return 0;
    return parseFloat(cleaned.replace(/\./g, '').replace(',', '.')) || 0;
  };

  const parseNomes = (nomeStr) => {
    if (nomeStr == null) return { vendedor: 'Desconhecido', mecanico: 'Desconhecido', isEmpty: true };
    const cleaned = String(nomeStr).replace(/"/g, '').trim();
    if (!cleaned || cleaned === '-' || cleaned.toLowerCase() === 'total' || cleaned === '0') {
        return { vendedor: 'Desconhecido', mecanico: 'Desconhecido', isEmpty: true };
    }
    const parts = cleaned.split(/[-/]/);
    return {
      vendedor: parts[0] ? parts[0].trim() : 'Desconhecido',
      mecanico: parts[1] ? parts[1].trim() : 'Desconhecido',
      isEmpty: false
    };
  };

  const parseDateStr = (dateStr) => {
    if (!dateStr) return new Date(); 
    const parts = String(dateStr).split(' ')[0].split('/'); 
    if (parts.length === 3) {
       const parsed = new Date(parts[2], parts[1] - 1, parts[0]);
       if (!isNaN(parsed.getTime())) return parsed;
    }
    const d = new Date(dateStr);
    return isNaN(d.getTime()) ? new Date() : d;
  };

  const formatNumberToCSV = (num) => (num || 0).toFixed(2).replace('.', ',');

  const exportDataCSV = (dados, fileName) => {
    if (!dados.length) return;
    const headers = [
      'Data', 'OS', 'Vendedor', 'Mecanico', 'Pecas (Bruto)', 'Servicos (Bruto)',
      'Faturamento Liquido', 'Descontos Aplicados', 'Custo Pecas (Original)',
      'Custo Ajustado (+20%)', 'Lucro Base',
      'Comissao Vendedor', 'Comissao Mecanico', 'Lucro da Empresa', 'Produtos/Descricao'
    ];
    const rows = dados.map(row => [
      row.dateObj.toLocaleDateString('pt-BR'), row.numeroOS, row.vendedor, row.mecanico,
      formatNumberToCSV(row.totalPecasBruto), formatNumberToCSV(row.totalServicosBruto),
      formatNumberToCSV(row.faturamentoLiquido ?? (row.vendaLiquida - 80)), formatNumberToCSV(row.desconto),
      formatNumberToCSV(row.custoOriginal), formatNumberToCSV(row.custoPecasAjustado),
      formatNumberToCSV(row.lucroBaseComissao),
      formatNumberToCSV(row.comissaoVendedor), formatNumberToCSV(row.comissaoMecanico),
      formatNumberToCSV(row.lucroRealEmpresa),
      (row.descricoes || []).map(d => typeof d === 'object' ? d.nome : d).join(' | ') 
    ].join(';'));

    const csvContent = "\uFEFF" + headers.join(';') + '\n' + rows.join('\n'); 
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', fileName);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const exportAllToCSV = () => {
    exportDataCSV(rawData, `relatorio_comissoes_geral_${new Date().toISOString().split('T')[0]}.csv`);
  };

  const handlePrintPDF = () => {
    const element = document.getElementById('pdf-content');
    if (!element) return;
    
    setIsGeneratingPdf(true);

    const generatePDF = () => {
      const opt = {
        margin:       [10, 10, 10, 10],
        filename:     `relatorio_comissoes_${new Date().toISOString().split('T')[0]}.pdf`,
        image:        { type: 'jpeg', quality: 0.98 },
        html2canvas:  { scale: 2, useCORS: true, logging: false },
        jsPDF:        { unit: 'mm', format: 'a4', orientation: 'landscape' }
      };

      element.classList.add('pdf-mode');
      
      window.html2pdf().set(opt).from(element).save().then(() => {
         element.classList.remove('pdf-mode');
         setIsGeneratingPdf(false);
      }).catch(err => {
         console.error("Erro ao gerar PDF:", err);
         element.classList.remove('pdf-mode');
         setIsGeneratingPdf(false);
      });
    };

    if (!window.html2pdf) {
      const script = document.createElement('script');
      script.src = 'https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js';
      script.onload = generatePDF;
      document.head.appendChild(script);
    } else {
      generatePDF();
    }
  };

  const processCSV = async (csvText, fileName) => {
    const cleanText = csvText.replace(/^\uFEFF/, '');
    const lines = cleanText.split('\n').filter(line => line.trim() !== '');
    if (lines.length < 2) return;

    const headerLine = lines[0].replace(/"/g, '').split(';');
    const findCol = (keywords) => {
      let idx = headerLine.findIndex(c => {
        const str = c.trim().toLowerCase();
        return keywords.some(kw => str === kw);
      });
      if (idx === -1) idx = headerLine.findIndex(c => keywords.some(kw => c.trim().toLowerCase().includes(kw)));
      return idx;
    };

    let iOs = findCol(['número', 'numero', 'os', 'ordem', 'nº']);
    const iNome = findCol(['nome']);
    const iPecas = findCol(['total das peças', 'peças', 'produto']);
    const iServicos = findCol(['total de serviços', 'serviços', 'servico']);
    const iPrecoTotal = findCol(['preço total', 'preco total', 'valor líquido', 'líquido', 'liquido']); 
    const iCusto = findCol(['preço de custo', 'custo']);
    const iData = findCol(['data', 'emissão', 'emissao', 'criado']);
    const iDescricao = findCol(['descrição', 'descricao', 'descriçao', 'detalhe', 'item']); 

    if (iOs === -1 && iNome !== 0) iOs = 0;

    const groupedOS = {};
    let currentOsId = null;
    let osCounter = 0;

    for (let i = 1; i < lines.length; i++) {
      const row = lines[i].split(';').map(val => val.replace(/"/g, '').trim());
      const isTotalRow = row.some(val => ['total', 'subtotal', 'totais'].includes(val.toLowerCase()) || val.toLowerCase().includes('total geral'));
      if (isTotalRow) continue;

      let osId = iOs !== -1 && row[iOs] ? row[iOs] : null;
      let nomeRaw = iNome !== -1 && row[iNome] ? row[iNome] : '';
      const { vendedor, mecanico, isEmpty } = parseNomes(nomeRaw);

      if (iNome !== -1 && isEmpty) continue;

      if (!osId) {
        if (!isEmpty) {
          osCounter++;
          currentOsId = `OS-SemNumero-${osCounter}`;
        }
        osId = currentOsId || `OS-SemNumero-${osCounter}`;
      } else {
        currentOsId = osId;
      }

      const totalPecas = parseCurrency(iPecas !== -1 ? row[iPecas] : '0');
      const totalServicos = parseCurrency(iServicos !== -1 ? row[iServicos] : '0');
      const precoTotal = parseCurrency(iPrecoTotal !== -1 ? row[iPrecoTotal] : '0');
      const custoOriginal = parseCurrency(iCusto !== -1 ? row[iCusto] : '0');
      const dataString = iData !== -1 && row[iData] ? row[iData] : null;
      const descricaoTexto = iDescricao !== -1 && row[iDescricao] ? row[iDescricao] : ''; 

      if (!groupedOS[osId]) {
        groupedOS[osId] = {
          id: `${fileName}-${osId}`, arquivo: fileName, numeroOS: osId, dateObj: parseDateStr(dataString),
          vendedor: !isEmpty ? vendedor : 'Desconhecido', mecanico: !isEmpty ? mecanico : 'Desconhecido',
          totalPecasBruto: 0, totalServicosBruto: 0, vendaTotalBruta: 0, vendaLiquida: 0, custoOriginal: 0,
          descricoes: [] 
        };
      }

      if (!isEmpty && groupedOS[osId].vendedor === 'Desconhecido') {
        groupedOS[osId].vendedor = vendedor;
        groupedOS[osId].mecanico = mecanico;
      }

      if (descricaoTexto && descricaoTexto !== '-' && descricaoTexto.toLowerCase() !== 'total') {
        const valorItemLinha = (iPrecoTotal !== -1) ? precoTotal : (totalPecas + totalServicos);
        groupedOS[osId].descricoes.push({
          nome: descricaoTexto,
          valor: valorItemLinha
        });
      }

      groupedOS[osId].totalPecasBruto += totalPecas;
      groupedOS[osId].totalServicosBruto += totalServicos;
      groupedOS[osId].vendaTotalBruta += (totalPecas + totalServicos);
      groupedOS[osId].vendaLiquida += (iPrecoTotal !== -1) ? precoTotal : (totalPecas + totalServicos);
      groupedOS[osId].custoOriginal += custoOriginal;
    }

    const parsedData = Object.values(groupedOS).map(os => {
      const custoPecasAjustado = os.custoOriginal * 1.20; 
      const custoOperacionalOS = CUSTO_OPERACIONAL_POR_OS; 
      
      const faturamentoLiquido = os.vendaLiquida - custoOperacionalOS;
      
      const lucroBaseComissao = faturamentoLiquido - custoPecasAjustado; 
      const comissaoVendedor = lucroBaseComissao > 0 ? lucroBaseComissao * 0.09 : 0;
      const comissaoMecanico = lucroBaseComissao > 0 ? lucroBaseComissao * 0.15 : 0;
      const lucroRealEmpresa = lucroBaseComissao - comissaoVendedor - comissaoMecanico;

      return {
        ...os, 
        faturamentoLiquido,
        desconto: os.vendaTotalBruta - os.vendaLiquida, 
        custoPecasAjustado, 
        custoOperacionalOS,
        lucroBaseComissao, 
        lucroRealEmpresa, 
        comissaoVendedor, 
        comissaoMecanico, 
        lucroNegativo: lucroBaseComissao < 0
      };
    });

    setDbStatus('salvando');
    const savePromises = parsedData.map(os => {
      if (!auth.currentUser) return Promise.resolve();
      const safeId = String(os.id).replace(/[\/\\?%*:|"<>]/g, '-');
      const docRef = doc(db, 'artifacts', appId, 'public', 'data', 'vendas', safeId);
      
      const dataToSave = { ...os, dateObj: os.dateObj.toISOString() };
      Object.keys(dataToSave).forEach(k => {
         if (dataToSave[k] === undefined) dataToSave[k] = null;
      });
      
      return setDoc(docRef, dataToSave);
    });
    
    await Promise.all(savePromises);
  };

  const handleFileUpload = (event) => {
    const files = Array.from(event.target.files);
    if (!files.length) return;
    if (uploadedFiles.length + files.length > 40) { setError('O limite máximo é de 40 planilhas na memória.'); return; }
    setError('');
    
    files.forEach(file => {
      if (!file.name.endsWith('.csv')) { setError(`O arquivo ${file.name} não é um CSV válido.`); return; }
      if (uploadedFiles.includes(file.name)) return;
      const reader = new FileReader();
      reader.onload = async (e) => {
         try {
            await processCSV(e.target.result, file.name);
         } catch (err) {
            console.error(err);
            setError(`Erro ao processar o arquivo ${file.name}: ` + err.message);
            setDbStatus('erro');
         }
      };
      reader.onerror = () => setError(`Erro crítico ao ler o arquivo ${file.name}.`);
      reader.readAsText(file);
    });
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // Filtra os dados centralmente baseado no perfil logado.
  const myData = useMemo(() => {
    if (!userProfile || isAdmin) return rawData;
    return rawData.filter(row => 
      (row.vendedor && row.vendedor.toLowerCase() === myLinkedName) || 
      (row.mecanico && row.mecanico.toLowerCase() === myLinkedName)
    );
  }, [rawData, userProfile, isAdmin, myLinkedName]);

  const { kpis, vendedores, mecanicos, temporalData, listVendedores, listMecanicos } = useMemo(() => {
    let kpis = { faturamentoLiquido: 0, totalPecasBruto: 0, totalServicosBruto: 0, custoAjustado: 0, custoOperacionalTotal: 0, lucroGeradoEquipe: 0, lucroEmpresa: 0, totalComissoes: 0, quantidadeOS: 0, minhaComissao: 0 };
    let mapVendedores = {}; let mapMecanicos = {};
    const timeSeriesData = { diario: {}, semanal: {}, quinzenal: {}, mensal: {} };
    const setVends = new Set(); const setMecs = new Set();

    myData.forEach(row => {
      const fatLiqDisplay = isAdmin ? row.vendaLiquida : (row.faturamentoLiquido ?? (row.vendaLiquida - 80));

      kpis.quantidadeOS += 1; 
      kpis.faturamentoLiquido += fatLiqDisplay; 
      kpis.totalPecasBruto += row.totalPecasBruto;
      kpis.totalServicosBruto += row.totalServicosBruto; 
      kpis.custoAjustado += row.custoPecasAjustado;
      kpis.custoOperacionalTotal += row.custoOperacionalOS || 80;
      kpis.lucroGeradoEquipe += row.lucroBaseComissao > 0 ? row.lucroBaseComissao : 0;
      kpis.lucroEmpresa += row.lucroRealEmpresa; 
      kpis.totalComissoes += (row.comissaoVendedor + row.comissaoMecanico);

      const isMyVenda = row.vendedor && row.vendedor.toLowerCase() === myLinkedName;
      const isMyMecanica = row.mecanico && row.mecanico.toLowerCase() === myLinkedName;

      // Soma isolada de comissão baseada exclusivamente no cargo do colaborador
      if (!isAdmin && myLinkedName) {
         if (isMyVenda) kpis.minhaComissao += row.comissaoVendedor;
         if (isMyMecanica) kpis.minhaComissao += row.comissaoMecanico;
      }

      if (row.vendedor && row.vendedor !== 'Desconhecido') setVends.add(row.vendedor); 
      if (row.mecanico && row.mecanico !== 'Desconhecido') setMecs.add(row.mecanico);

      if (!mapVendedores[row.vendedor]) mapVendedores[row.vendedor] = { nome: row.vendedor, vendas: 0, lucroGerado: 0, comissao: 0, os: 0 };
      mapVendedores[row.vendedor].vendas += fatLiqDisplay; mapVendedores[row.vendedor].lucroGerado += row.lucroBaseComissao;
      mapVendedores[row.vendedor].comissao += row.comissaoVendedor; mapVendedores[row.vendedor].os += 1;

      if (!mapMecanicos[row.mecanico]) mapMecanicos[row.mecanico] = { nome: row.mecanico, vendas: 0, lucroGerado: 0, comissao: 0, os: 0 };
      mapMecanicos[row.mecanico].vendas += fatLiqDisplay; mapMecanicos[row.mecanico].lucroGerado += row.lucroBaseComissao;
      mapMecanicos[row.mecanico].comissao += row.comissaoMecanico; mapMecanicos[row.mecanico].os += 1;

      const dObj = row.dateObj;
      const d = dObj.getDate().toString().padStart(2, '0');
      const m = (dObj.getMonth() + 1).toString().padStart(2, '0');
      const y = dObj.getFullYear();

      const diario = `${d}/${m}/${y}`;
      const weekNum = Math.ceil(dObj.getDate() / 7);
      const semanal = `Semana ${weekNum > 4 ? 4 : weekNum} (${m}/${y})`; 
      const quinzenal = dObj.getDate() <= 15 ? `1ª Quinzena (${m}/${y})` : `2ª Quinzena (${m}/${y})`;
      const mensal = `${m}/${y}`;

      ['diario', 'semanal', 'quinzenal', 'mensal'].forEach(type => {
        const pKey = { diario, semanal, quinzenal, mensal }[type];
        if (!timeSeriesData[type][pKey]) timeSeriesData[type][pKey] = { period: pKey, sortValue: dObj.getTime(), vendasTotais: 0, comissoes: 0, vendedores: {}, mecanicos: {} };
        
        const pData = timeSeriesData[type][pKey];
        pData.vendasTotais += fatLiqDisplay; 
        pData.comissoes += (row.comissaoVendedor + row.comissaoMecanico);
        
        if (isAdmin || isMyVenda) {
            if (!pData.vendedores[row.vendedor]) pData.vendedores[row.vendedor] = 0; 
            pData.vendedores[row.vendedor] += row.comissaoVendedor;
        }
        if (isAdmin || isMyMecanica) {
            if (!pData.mecanicos[row.mecanico]) pData.mecanicos[row.mecanico] = 0; 
            pData.mecanicos[row.mecanico] += row.comissaoMecanico;
        }
      });
    });

    const formatArray = (mapObj) => Object.values(mapObj).map(x => ({...x, ticketMedio: x.vendas / x.os, margemLucro: x.vendas > 0 ? (x.lucroGerado / x.vendas) * 100 : 0})).sort((a, b) => b.comissao - a.comissao);
    
    let finalVendedores = formatArray(mapVendedores).filter(v => v.nome !== 'Desconhecido');
    let finalMecanicos = formatArray(mapMecanicos).filter(m => m.nome !== 'Desconhecido');

    if (!isAdmin && myLinkedName) {
       finalVendedores = finalVendedores.filter(v => v.nome.toLowerCase() === myLinkedName);
       finalMecanicos = finalMecanicos.filter(m => m.nome.toLowerCase() === myLinkedName);
    }

    const formattedTemporal = {};
    ['diario', 'semanal', 'quinzenal', 'mensal'].forEach(t => { formattedTemporal[t] = Object.values(timeSeriesData[t]).sort((a, b) => a.sortValue - b.sortValue); });

    return { 
      kpis, 
      vendedores: finalVendedores, 
      mecanicos: finalMecanicos, 
      temporalData: formattedTemporal, 
      listVendedores: Array.from(setVends).filter(v => isAdmin || v.toLowerCase() === myLinkedName), 
      listMecanicos: Array.from(setMecs).filter(m => isAdmin || m.toLowerCase() === myLinkedName) 
    };
  }, [myData, userProfile, isAdmin, myLinkedName]);

  useEffect(() => {
    if (!userProfile) return;
    if (!isAdmin) {
      const hasVenda = listVendedores.includes(userProfile.linkedName || userProfile.nome);
      const hasMecanica = listMecanicos.includes(userProfile.linkedName || userProfile.nome);
      if (hasMecanica && !hasVenda) {
        setExtratoRole('mecanico');
      } else {
        setExtratoRole('vendedor');
      }
      setExtratoName(myLinkedName);
    } else {
      if (extratoRole === 'vendedor' && listVendedores.length > 0 && !listVendedores.includes(extratoName)) {
        setExtratoName(listVendedores[0]);
      } else if (extratoRole === 'mecanico' && listMecanicos.length > 0 && !listMecanicos.includes(extratoName)) {
        setExtratoName(listMecanicos[0]);
      }
    }
  }, [userProfile, isAdmin, myLinkedName, extratoRole, listVendedores, listMecanicos]);

  const sortedProdutos = useMemo(() => {
    const productMap = {};
    myData.forEach(os => {
      if (os.descricoes && Array.isArray(os.descricoes)) {
        os.descricoes.forEach(desc => {
          const isObject = typeof desc === 'object' && desc !== null;
          const cleanDesc = (isObject ? desc.nome : desc).trim();
          const valorItem = isObject ? (desc.valor || 0) : 0;

          if (cleanDesc) {
            if (!productMap[cleanDesc]) {
              productMap[cleanDesc] = { nome: cleanDesc, qtd: 0, valorTotal: 0 };
            }
            productMap[cleanDesc].qtd += 1;
            productMap[cleanDesc].valorTotal += valorItem;
          }
        });
      }
    });
    
    const arrayProdutos = Object.values(productMap);
    const sorted = arrayProdutos.sort((a, b) => {
      if (sortProductsBy === 'qtd') return b.qtd - a.qtd;
      return b.valorTotal - a.valorTotal;
    });
      
    const maxScaleValue = sorted.length > 0 ? sorted[0][sortProductsBy === 'qtd' ? 'qtd' : 'valorTotal'] : 1;
    return sorted.map(item => ({ ...item, percent: (item[sortProductsBy === 'qtd' ? 'qtd' : 'valorTotal'] / (maxScaleValue || 1)) * 100 }));
  }, [myData, sortProductsBy]);

  const searchedOsData = useMemo(() => {
    if (!searchOs) return null;
    return myData.find(os => os.numeroOS.toLowerCase() === searchOs.toLowerCase().trim());
  }, [searchOs, myData]);

  const extratoIndividual = useMemo(() => {
    if (!extratoName) return { transacoes: [], kpis: null, topProdutos: [] };

    const transacoesFiltradas = rawData.filter(row => {
      if (extratoRole === 'vendedor') return row.vendedor?.toLowerCase() === extratoName.toLowerCase();
      return row.mecanico?.toLowerCase() === extratoName.toLowerCase();
    });

    let osCount = 0;
    let fatTotal = 0;
    let comissaoTotal = 0;
    const prodMap = {};

    transacoesFiltradas.forEach(row => {
      osCount++;
      const fatLiq = row.faturamentoLiquido ?? (row.vendaLiquida - 80);
      fatTotal += fatLiq;
      comissaoTotal += extratoRole === 'vendedor' ? row.comissaoVendedor : row.comissaoMecanico;

      if (row.descricoes && Array.isArray(row.descricoes)) {
        row.descricoes.forEach(desc => {
          const isObject = typeof desc === 'object' && desc !== null;
          const cleanDesc = (isObject ? desc.nome : desc).trim();
          if (cleanDesc) {
            prodMap[cleanDesc] = (prodMap[cleanDesc] || 0) + 1;
          }
        });
      }
    });

    const topProdutos = Object.entries(prodMap)
      .map(([nome, qtd]) => ({ nome, qtd }))
      .sort((a, b) => b.qtd - a.qtd)
      .slice(0, 5);

    return {
      transacoes: transacoesFiltradas,
      kpis: { osCount, fatTotal, comissaoTotal, ticketMedio: osCount > 0 ? fatTotal / osCount : 0 },
      topProdutos
    };
  }, [rawData, extratoName, extratoRole]);

  const formatBRL = (value) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
  const formatPercent = (value) => new Intl.NumberFormat('pt-BR', { style: 'decimal', maximumFractionDigits: 1 }).format(value) + '%';
  const getMedalColor = (index) => {
    if (index === 0) return 'text-yellow-500 bg-yellow-100'; 
    if (index === 1) return 'text-slate-500 bg-slate-200'; 
    if (index === 2) return 'text-amber-700 bg-amber-100'; 
    return 'text-slate-400 bg-slate-50'; 
  };

  // ==========================================
  // CONFIGURAÇÃO DO MENU LATERAL (SIDEBAR)
  // ==========================================
  // O array abaixo mapeia perfeitamente a identidade visual original (cores e fundos) para o novo formato vertical
  const NAV_ITEMS = [
    { id: 'equipe', label: 'Dashboard Resumo', icon: LayoutDashboard, adminOnly: false, activeStyle: 'text-blue-700 bg-blue-50 border-blue-200' },
    { id: 'evolucao', label: 'Evolução no Tempo', icon: CalendarDays, adminOnly: false, activeStyle: 'text-indigo-700 bg-indigo-50 border-indigo-200' },
    { id: 'relatorios', label: 'Relatórios & Peças', icon: Package, adminOnly: false, activeStyle: 'text-purple-700 bg-purple-50 border-purple-200' },
    { id: 'extrato', label: 'Extrato Individual', icon: FileSpreadsheet, adminOnly: false, activeStyle: 'text-amber-700 bg-amber-50 border-amber-200' },
    { id: 'admin', label: 'DRE Administração', icon: Lock, adminOnly: true, activeStyle: 'text-slate-900 bg-slate-100 border-slate-300' },
    { id: 'usuarios', label: 'Gestão de Usuários', icon: UserPlus, adminOnly: true, activeStyle: 'text-emerald-700 bg-emerald-50 border-emerald-200' },
    { id: 'configuracoes', label: 'Configurações', icon: Settings, adminOnly: true, activeStyle: 'text-slate-800 bg-slate-200 border-slate-300' }
  ];

  const renderNavItems = () => (
    <nav className="flex-1 px-3 py-6 space-y-1.5 overflow-y-auto overflow-x-hidden">
      {!isSidebarCollapsed && <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-4 px-3">Menu Principal</div>}
      {NAV_ITEMS.filter(item => !item.adminOnly || isAdmin).map(item => {
        const Icon = item.icon;
        const isActive = activeTab === item.id;
        return (
          <button
            key={item.id}
            title={isSidebarCollapsed ? item.label : ''}
            onClick={() => { setActiveTab(item.id); setIsMobileMenuOpen(false); }}
            className={`w-full flex items-center ${isSidebarCollapsed ? 'justify-center px-0' : 'justify-start px-4'} gap-3 py-3 rounded-xl transition-all font-medium text-sm border ${
              isActive
                ? `${item.activeStyle} shadow-sm font-bold`
                : 'text-slate-500 border-transparent hover:bg-slate-100 hover:text-slate-800'
            }`}
          >
            <Icon className={`w-5 h-5 shrink-0 ${isActive ? '' : 'text-slate-400'}`} />
            {!isSidebarCollapsed && <span className="whitespace-nowrap overflow-hidden text-ellipsis">{item.label}</span>}
          </button>
        );
      })}
    </nav>
  );

  const OsTable = ({ data, profileRole }) => (
    <div className="overflow-x-auto print:overflow-visible">
      <table className="w-full text-left whitespace-nowrap">
        <thead>
          <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 text-xs uppercase tracking-wider font-semibold">
            <th className="p-4">OS / Colab.</th>
            <th className="p-4 text-slate-900">Fat. Líquido</th>
            {profileRole === 'admin' ? (
              <>
                <th className="p-4 text-orange-600 bg-orange-50/50" title="Custo Exato da Peça cobrado">Custo Orig.</th>
                <th className="p-4 text-red-600 bg-red-50/50" title="Custo da Peça Inflado em 20%">Peças (+20%)</th>
                <th className="p-4 text-amber-600 bg-amber-50/50" title="Custo Fixo por OS deduzido">Fixo (80)</th>
              </>
            ) : (
              <th className="p-4 text-orange-600 bg-orange-50/50" title="Custo de Peças">Custo de Peças</th>
            )}
            <th className="p-4 text-emerald-600">Lucro Base</th>
            
            {(profileRole === 'admin' || profileRole === 'vendedor') && (
              <th className="p-4 text-indigo-600">Com. Vend.</th>
            )}
            {(profileRole === 'admin' || profileRole === 'mecanico') && (
              <th className="p-4 text-emerald-600">Com. Mec.</th>
            )}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 text-sm">
          {data.map((row) => {
            const fatLiqDisplay = profileRole === 'admin' ? row.vendaLiquida : (row.faturamentoLiquido ?? (row.vendaLiquida - 80));
            return (
              <tr key={row.id} className={`transition-colors print:break-inside-avoid ${row.lucroNegativo ? 'bg-red-50/30 hover:bg-red-100/50' : 'hover:bg-slate-50'} ${row.vendedor?.toLowerCase() === myLinkedName || row.mecanico?.toLowerCase() === myLinkedName ? 'bg-indigo-50/30' : ''}`}>
                <td className="p-4">
                  <div className="font-bold text-slate-800 text-xs">OS: {row.numeroOS}</div>
                  <div className={`text-[11px] font-medium mt-0.5 ${row.vendedor?.toLowerCase() === myLinkedName && profileRole === 'vendedor' ? 'text-indigo-600 font-bold' : 'text-slate-600'}`}>V: {row.vendedor}</div>
                  <div className={`text-[11px] ${row.mecanico?.toLowerCase() === myLinkedName && profileRole === 'mecanico' ? 'text-emerald-600 font-bold' : 'text-slate-500'}`}>M: {row.mecanico}</div>
                </td>
                <td className="p-4">
                  <div className="font-bold text-slate-800">{formatBRL(fatLiqDisplay)}</div>
                  {row.desconto > 0 && <div className="text-[10px] text-red-500">Desc: -{formatBRL(row.desconto)}</div>}
                </td>
                
                {profileRole === 'admin' ? (
                  <>
                    <td className="p-4 font-medium text-orange-500 bg-orange-50/20">{formatBRL(row.custoOriginal)}</td>
                    <td className="p-4 font-bold text-red-600 bg-red-50/20">-{formatBRL(row.custoPecasAjustado)}</td>
                    <td className="p-4 font-bold text-amber-600 bg-amber-50/20">-{formatBRL(row.custoOperacionalOS)}</td>
                  </>
                ) : (
                  <td className="p-4 font-bold text-orange-600 bg-orange-50/20">-{formatBRL(row.custoPecasAjustado)}</td>
                )}
                
                <td className="p-4">
                  {row.lucroNegativo ? <span className="text-red-600 font-bold bg-red-100 px-2 py-0.5 rounded text-xs">Prejuízo</span> : <span className="font-bold text-emerald-600">{formatBRL(row.lucroBaseComissao)}</span>}
                </td>
                
                {(profileRole === 'admin' || profileRole === 'vendedor') && (
                  <td className="p-4 font-bold text-indigo-600">{formatBRL(row.comissaoVendedor)}</td>
                )}
                {(profileRole === 'admin' || profileRole === 'mecanico') && (
                  <td className="p-4 font-bold text-emerald-600">{formatBRL(row.comissaoMecanico)}</td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );

  if (!userProfile) {
    return <LoginScreen onLogin={(profile) => { setUserProfile(profile); setActiveTab('equipe'); }} dbUsers={dbUsers} />;
  }

  return (
    <>
      <style>{`
        /* Otimizações de layout para Sidebar e PDF */
        body, html { margin: 0; padding: 0; height: 100%; overflow: hidden; }
        
        @media print {
          body, html { background-color: white !important; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; height: auto !important; overflow: visible !important; }
          #root { height: auto !important; overflow: visible !important; }
          .no-print { display: none !important; }
          .print-expand { max-height: none !important; overflow: visible !important; }
          .shadow-sm, .shadow-md, .shadow-lg, .shadow-xl { box-shadow: none !important; }
        }
        
        .pdf-mode { background-color: white !important; height: auto !important; overflow: visible !important; }
        .pdf-mode > div { height: auto !important; overflow: visible !important; display: block !important; }
        .pdf-mode .no-print { display: none !important; }
        .pdf-mode .print-expand { max-height: none !important; overflow: visible !important; }
        .pdf-mode .shadow-sm, .pdf-mode .shadow-md, .pdf-mode .shadow-lg, .pdf-mode .shadow-xl { box-shadow: none !important; }
      `}</style>
      
      <div className="flex h-screen bg-slate-50 overflow-hidden font-sans text-slate-800">
        
        {/* SIDEBAR DESKTOP (Branca para manter a identidade visual clara e limpa) */}
        <aside className={`hidden md:flex flex-col ${isSidebarCollapsed ? 'w-20' : 'w-72'} bg-white border-r border-slate-200 shadow-sm z-20 no-print relative transition-all duration-300 ease-in-out`}>
          
          {/* Botão de Toggle Lateral */}
          <button 
            onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)} 
            className="absolute -right-3.5 top-8 bg-white border border-slate-200 rounded-full p-1.5 text-slate-400 hover:text-blue-600 shadow-sm z-30 transition-colors"
            title={isSidebarCollapsed ? "Expandir Menu" : "Recolher Menu"}
          >
            {isSidebarCollapsed ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronLeft className="w-3.5 h-3.5" />}
          </button>

          <div className={`p-6 flex items-center ${isSidebarCollapsed ? 'justify-center px-0' : 'gap-3'} border-b border-slate-100 h-24 shrink-0`}>
            <div className="bg-blue-50 p-2 rounded-xl border border-blue-100 shadow-sm shrink-0">
              <Database className="w-6 h-6 text-blue-600" />
            </div>
            {!isSidebarCollapsed && (
              <div className="overflow-hidden whitespace-nowrap transition-all duration-300">
                <h1 className="text-xl font-black text-slate-900 tracking-tight leading-none">Comissões</h1>
                <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold mt-1">Gestão Financeira</p>
              </div>
            )}
          </div>
          
          {renderNavItems()}

          <div className="p-4 border-t border-slate-100 bg-slate-50/80">
            {!isSidebarCollapsed && <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3 px-2">Sessão Ativa</div>}
            <div className={`flex items-center ${isSidebarCollapsed ? 'justify-center p-2' : 'gap-3 p-3'} bg-white rounded-xl border border-slate-200 shadow-sm relative group transition-all`}>
              <div className="bg-slate-100 w-10 h-10 rounded-full flex items-center justify-center shrink-0 border border-slate-200" title={isSidebarCollapsed ? userProfile.nome : ''}>
                <UserCircle className="w-6 h-6 text-slate-500" />
              </div>
              {!isSidebarCollapsed && (
                <div className="flex-1 min-w-0 transition-all duration-300">
                  <p className="text-sm font-bold text-slate-800 truncate">{userProfile.nome}</p>
                  <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">{userProfile.role}</p>
                </div>
              )}
              <button 
                onClick={() => setUserProfile(null)} 
                className={`p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all shrink-0 ${isSidebarCollapsed ? 'absolute -top-12 opacity-0 group-hover:opacity-100 bg-white border border-slate-200 shadow-md right-1/2 translate-x-1/2' : ''}`} 
                title="Sair do Sistema"
              >
                <LogOut className="w-5 h-5 shrink-0" />
              </button>
            </div>
          </div>
        </aside>

        {/* SIDEBAR MOBILE (OVERLAY) */}
        {isMobileMenuOpen && (
          <div className="md:hidden fixed inset-0 z-50 flex no-print">
            <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => setIsMobileMenuOpen(false)}></div>
            <aside className="relative flex flex-col w-72 max-w-[80%] h-full bg-white shadow-2xl transform transition-transform">
              <div className="p-5 flex items-center justify-between border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <div className="bg-blue-50 p-1.5 rounded-lg border border-blue-100"><Database className="w-5 h-5 text-blue-600" /></div>
                  <span className="text-lg font-black text-slate-900 tracking-tight">Comissões</span>
                </div>
                <button onClick={() => setIsMobileMenuOpen(false)} className="text-slate-400 hover:text-slate-800 hover:bg-slate-100 p-1.5 rounded-lg">
                  <X className="w-5 h-5" />
                </button>
              </div>
              {renderNavItems()}
              <div className="p-4 border-t border-slate-100 bg-slate-50">
                <div className="flex items-center justify-between bg-white p-3 rounded-xl border border-slate-200 shadow-sm">
                  <div className="flex items-center gap-3">
                    <UserCircle className="w-8 h-8 text-slate-400" />
                    <div>
                      <p className="text-sm font-bold text-slate-800">{userProfile.nome}</p>
                      <p className="text-[10px] text-slate-500 uppercase font-semibold">{userProfile.role}</p>
                    </div>
                  </div>
                  <button onClick={() => setUserProfile(null)} className="text-slate-400 hover:text-red-500 p-2 hover:bg-red-50 rounded-lg">
                    <LogOut className="w-5 h-5" />
                  </button>
                </div>
              </div>
            </aside>
          </div>
        )}

        {/* ÁREA PRINCIPAL DO DASHBOARD */}
        <div className="flex-1 flex flex-col h-screen overflow-hidden relative">
          
          {/* CABEÇALHO SUPERIOR (TOP BAR COMPACTA) */}
          <header className="bg-white border-b border-slate-200 px-4 md:px-8 py-4 flex items-center justify-between z-10 shadow-sm no-print shrink-0">
            <div className="flex items-center gap-4">
              <button onClick={() => setIsMobileMenuOpen(true)} className="md:hidden p-2 -ml-2 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors">
                <Menu className="w-6 h-6" />
              </button>
              
              <div className="hidden sm:flex items-center gap-2 text-[11px] font-bold px-3.5 py-1.5 rounded-full uppercase tracking-wider border bg-slate-50 border-slate-200 text-slate-500 shadow-sm">
                {dbStatus === 'conectando' && <><Loader2 className="w-3.5 h-3.5 animate-spin text-blue-500" /> Sincronizando</>}
                {dbStatus === 'sincronizado' && <><Cloud className="w-3.5 h-3.5 text-emerald-500" /> Nuvem Ativa</>}
                {dbStatus === 'salvando' && <><RefreshCw className="w-3.5 h-3.5 text-blue-500 animate-spin" /> Guardando</>}
                {dbStatus === 'erro' && <><AlertCircle className="w-3.5 h-3.5 text-red-500" /> Offline</>}
              </div>
            </div>

            <div className="flex items-center gap-3">
              {uploadedFiles.length > 0 && isAdmin && (
                <div className="hidden lg:flex items-center gap-2 bg-slate-50 text-slate-500 px-3 py-2 rounded-lg border border-slate-200 text-xs font-bold uppercase tracking-wider shadow-sm">
                  <FileText className="w-4 h-4 text-slate-400" /> {uploadedFiles.length} / 40 Docs
                </div>
              )}

              <button 
                onClick={handlePrintPDF} 
                disabled={isGeneratingPdf}
                className="cursor-pointer bg-white border border-slate-200 hover:bg-slate-50 disabled:opacity-50 text-slate-700 px-4 py-2.5 rounded-xl flex items-center gap-2 font-bold transition-all text-xs sm:text-sm shadow-sm hover:shadow"
              >
                {isGeneratingPdf ? <Loader2 className="w-4 h-4 text-slate-500 animate-spin" /> : <Printer className="w-4 h-4 text-slate-500" />}
                <span className="hidden sm:inline">{isGeneratingPdf ? 'A processar PDF...' : 'Exportar Vista (PDF)'}</span>
              </button>

              {isAdmin && (
                <label className="cursor-pointer bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-xl flex items-center gap-2 font-bold transition-all shadow-sm hover:shadow text-xs sm:text-sm">
                  <UploadCloud className="w-4 h-4" />
                  <span className="hidden sm:inline">Subir Planilhas</span>
                  <input type="file" accept=".csv" multiple ref={fileInputRef} className="hidden" onChange={handleFileUpload} />
                </label>
              )}
            </div>
          </header>

          {/* ÁREA DE ALERTAS */}
          {error && (
            <div className="m-4 md:mx-8 md:mt-6 bg-red-50 border border-red-200 text-red-700 p-4 rounded-xl flex items-center gap-3 shrink-0 no-print shadow-sm">
              <AlertCircle className="w-6 h-6" /> <p className="font-medium text-sm">{error}</p>
            </div>
          )}

          {/* ÁREA DE CONTEÚDO SCROLLÁVEL */}
          <main id="pdf-content" className="flex-1 overflow-y-auto p-4 md:p-8 relative scroll-smooth">
            
            {/* EXTRATO INDIVIDUAL */}
            {activeTab === 'extrato' && (
              <div className="space-y-6 animate-in fade-in duration-300 max-w-5xl mx-auto">
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row items-center gap-4 no-print">
                  <div className="flex-1 flex flex-col sm:flex-row items-center gap-4 w-full">
                    <div className="flex justify-center sm:justify-start items-center gap-2 text-amber-700 font-bold bg-amber-50 px-4 py-3 rounded-xl border border-amber-200 w-full sm:w-auto">
                      <Briefcase className="w-5 h-5" /> Gerador de Extratos
                    </div>
                    
                    <div className="flex flex-col sm:flex-row w-full gap-2">
                      <select 
                        disabled={!isAdmin}
                        value={extratoRole} 
                        onChange={e => { setExtratoRole(e.target.value); setExtratoName(''); }} 
                        className="p-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-amber-500 outline-none bg-white text-sm font-medium w-full sm:w-40 disabled:bg-slate-50 disabled:text-slate-400"
                      >
                        <option value="vendedor">Vendedor</option>
                        <option value="mecanico">Mecânico</option>
                      </select>

                      <select 
                        disabled={!isAdmin}
                        value={extratoName} 
                        onChange={e => setExtratoName(e.target.value)} 
                        className="p-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-amber-500 outline-none bg-white text-sm font-bold w-full disabled:bg-slate-50 disabled:text-slate-400"
                      >
                        <option value="" disabled>Selecione um nome...</option>
                        {(extratoRole === 'vendedor' ? listVendedores : listMecanicos).map(n => (
                          <option key={n} value={n}>{n}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                {!extratoName ? (
                  <div className="text-center p-12 bg-white rounded-2xl border border-slate-200 text-slate-500 shadow-sm">
                    Selecione um perfil e um nome acima para gerar o extrato detalhado.
                  </div>
                ) : (
                  <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 md:p-10 print-expand relative overflow-hidden">
                    <div className="border-b-4 border-slate-900 pb-6 mb-8 flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
                      <div>
                        <h2 className="text-3xl font-black text-slate-900 tracking-tight">Extrato de Comissões</h2>
                        <p className="text-slate-500 text-sm mt-1 uppercase tracking-wider font-semibold">Desempenho Individual de Colaborador</p>
                      </div>
                      <div className="text-left md:text-right">
                        <div className="text-2xl font-black text-slate-800">{extratoName}</div>
                        <div className="text-xs font-bold text-amber-600 bg-amber-50 inline-block px-3 py-1 rounded-full border border-amber-200 mt-2 uppercase tracking-wider shadow-sm">
                          Perfil: {extratoRole}
                        </div>
                      </div>
                    </div>

                    <div className="bg-gradient-to-br from-slate-900 to-slate-800 rounded-3xl p-8 md:p-10 mb-8 text-white shadow-xl flex flex-col md:flex-row items-center justify-between gap-8 print:break-inside-avoid relative overflow-hidden">
                      <div className="absolute -right-10 -top-10 opacity-5 pointer-events-none">
                        <Award className="w-64 h-64" />
                      </div>
                      
                      <div className="flex items-center gap-5 z-10 w-full md:w-auto">
                        <div className="bg-amber-400/20 p-4 rounded-2xl border border-amber-400/30 backdrop-blur-sm">
                          <HandCoins className="w-10 h-10 text-amber-400" />
                        </div>
                        <div>
                          <p className="text-slate-400 text-xs uppercase tracking-widest font-bold mb-1">Total a Receber</p>
                          <h3 className="text-5xl md:text-6xl font-black text-white tracking-tighter">{formatBRL(extratoIndividual.kpis.comissaoTotal)}</h3>
                          <p className="text-slate-400 text-[11px] mt-2 max-w-xs leading-relaxed">Valor calculado sobre margem base, abatendo taxas e custos da loja.</p>
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-2 gap-4 w-full md:w-auto z-10">
                        <div className="bg-slate-800/80 border border-slate-700/50 p-4 rounded-2xl backdrop-blur-md">
                          <p className="text-[10px] text-slate-400 uppercase tracking-widest font-bold">Total de Vendas</p>
                          <p className="text-xl font-bold text-white mt-1">{formatBRL(extratoIndividual.kpis.fatTotal)}</p>
                        </div>
                        <div className="bg-slate-800/80 border border-slate-700/50 p-4 rounded-2xl backdrop-blur-md">
                          <p className="text-[10px] text-slate-400 uppercase tracking-widest font-bold">Ordens (OS)</p>
                          <p className="text-xl font-bold text-white mt-1">{extratoIndividual.kpis.osCount} Serv.</p>
                        </div>
                        <div className="col-span-2 bg-slate-800/80 border border-slate-700/50 p-4 rounded-2xl backdrop-blur-md">
                          <p className="text-[10px] text-slate-400 uppercase tracking-widest font-bold">Ticket Médio por OS</p>
                          <p className="text-xl font-bold text-white mt-1">{formatBRL(extratoIndividual.kpis.ticketMedio)}</p>
                        </div>
                      </div>
                    </div>

                    {extratoIndividual.topProdutos.length > 0 && (
                      <div className="mb-10 print:break-inside-avoid">
                        <h4 className="text-sm font-black text-slate-800 uppercase tracking-widest mb-5 flex items-center gap-2 border-b-2 border-slate-100 pb-3">
                          <Trophy className="w-5 h-5 text-amber-500" /> Top 5 Itens Mais Vendidos por Si
                        </h4>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                          {extratoIndividual.topProdutos.map((prod, idx) => (
                            <div key={idx} className="bg-slate-50 hover:bg-amber-50 border border-slate-200 hover:border-amber-200 transition-colors rounded-2xl p-4 flex flex-col justify-between shadow-sm">
                              <span className="text-sm font-bold text-slate-700 leading-tight mb-3">{prod.nome}</span>
                              <span className="text-[11px] font-black text-amber-700 bg-amber-100/80 w-fit px-2.5 py-1 rounded-md uppercase tracking-wider">{prod.qtd}x Faturados</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="print-expand bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
                      <div className="p-5 border-b border-slate-100 bg-slate-50/80">
                        <h4 className="text-sm font-black text-slate-800 uppercase tracking-widest flex items-center gap-2">
                          <FileText className="w-5 h-5 text-blue-600" /> Histórico Analítico de Transações
                        </h4>
                      </div>
                      <OsTable data={extratoIndividual.transacoes} profileRole={extratoRole} />
                    </div>

                    <div className="hidden print:block mt-12 pt-4 border-t border-slate-200 text-center text-xs text-slate-400 font-medium">
                      Documento gerado automaticamente pelo Sistema de Gestão de Comissões. Informação estritamente confidencial.
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* ABA DE RELATÓRIOS GERAIS */}
            {activeTab === 'relatorios' && (
              <div className="space-y-6 animate-in fade-in duration-300">
                {myData.length === 0 && <div className="text-center p-12 bg-white rounded-2xl border border-slate-200 text-slate-500 shadow-sm">Nenhum dado para analisar.</div>}
                {myData.length > 0 && (
                  <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
                    <div className="xl:col-span-1 flex flex-col gap-6">
                      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 no-print">
                        <h2 className="text-lg font-bold text-slate-900 mb-2 flex items-center gap-2">
                          <Search className="w-5 h-5 text-purple-600" /> Buscar OS Completa
                        </h2>
                        <p className="text-sm text-slate-500 mb-4">Insira o número da Ordem de Serviço para ver os detalhes e peças associadas.</p>
                        <div className="relative">
                          <input 
                            type="text" 
                            value={searchOs}
                            onChange={(e) => setSearchOs(e.target.value)}
                            placeholder="Nº da OS..."
                            className="w-full p-3.5 pl-11 border border-slate-300 rounded-xl focus:ring-2 focus:ring-purple-500 outline-none text-slate-800 font-medium shadow-sm"
                          />
                          <Search className="w-5 h-5 text-slate-400 absolute left-4 top-4" />
                        </div>
                      </div>

                      {searchOs && !searchedOsData && (
                        <div className="bg-slate-100 border border-slate-200 p-6 rounded-2xl text-center text-slate-500 font-medium shadow-sm">
                          Ordem de Serviço "{searchOs}" não encontrada.
                        </div>
                      )}
                      
                      {searchedOsData && (
                        <div className="bg-amber-50 rounded-2xl shadow-sm border border-amber-200 p-6 relative overflow-hidden print-expand">
                          <div className="absolute top-0 left-0 right-0 flex gap-2 -mt-2">
                             {[...Array(25)].map((_, i) => <div key={i} className="w-3 h-3 bg-slate-50 rotate-45 transform origin-bottom"></div>)}
                          </div>
                          
                          <div className="pt-4 pb-3 border-b border-dashed border-amber-300 mb-5">
                            <div className="text-[10px] font-bold text-amber-500 uppercase tracking-widest text-center">Relatório Transacional</div>
                            <h3 className="text-3xl font-black text-amber-900 text-center mt-1">OS Nº {searchedOsData.numeroOS}</h3>
                            <div className="text-center text-amber-700 text-xs mt-2 font-bold">{searchedOsData.dateObj.toLocaleDateString('pt-BR')}</div>
                          </div>

                          <div className="space-y-2.5 mb-5 text-sm text-amber-900">
                            <div className="flex justify-between items-center bg-white/50 p-2.5 rounded-lg border border-amber-100"><span className="text-amber-700 font-medium">Vendedor:</span> <span className="font-bold text-amber-950">{searchedOsData.vendedor}</span></div>
                            <div className="flex justify-between items-center bg-white/50 p-2.5 rounded-lg border border-amber-100"><span className="text-amber-700 font-medium">Mecânico:</span> <span className="font-bold text-amber-950">{searchedOsData.mecanico}</span></div>
                          </div>

                          <div className="space-y-3 mb-6 text-sm text-amber-900 bg-amber-100/50 p-5 rounded-xl border border-amber-200">
                            <div className="flex justify-between items-center"><span className="text-amber-700 font-medium">Faturamento Líq:</span> <span className="font-bold text-base">{formatBRL(isAdmin ? searchedOsData.vendaLiquida : searchedOsData.faturamentoLiquido ?? (searchedOsData.vendaLiquida - 80))}</span></div>
                            <div className="flex justify-between items-center"><span className="text-amber-700 font-medium">Custos (+20%):</span> <span className="font-bold text-red-600">-{formatBRL(searchedOsData.custoPecasAjustado)}</span></div>
                            <div className="w-full h-px bg-amber-200/60 my-2"></div>
                            <div className="flex justify-between items-center"><span className="text-amber-800 font-bold uppercase text-[10px] tracking-wider">Lucro Base:</span> <span className="font-black text-lg text-emerald-600">{formatBRL(searchedOsData.lucroBaseComissao)}</span></div>
                          </div>

                          <div className="mb-2">
                            <h4 className="text-xs font-black text-amber-800 uppercase tracking-wider mb-3 flex items-center gap-1.5"><Package className="w-4 h-4 text-amber-600"/> Descritivo de Produtos</h4>
                            {searchedOsData.descricoes && searchedOsData.descricoes.length > 0 ? (
                              <ul className="space-y-2">
                                {searchedOsData.descricoes.map((desc, idx) => {
                                  const nomeProd = typeof desc === 'object' ? desc.nome : desc;
                                  const valorProd = typeof desc === 'object' ? desc.valor : 0;
                                  return (
                                    <li key={idx} className="bg-white p-3 rounded-xl border border-amber-200 text-sm text-amber-950 flex flex-col gap-2 shadow-sm print:break-inside-avoid">
                                      <div className="font-bold flex items-start gap-2 leading-tight">
                                        <Tag className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                                        {nomeProd}
                                      </div>
                                      {valorProd > 0 && (
                                        <div className="self-end text-emerald-700 font-black bg-emerald-50 px-2.5 py-1 rounded-md border border-emerald-100/50">
                                          {formatBRL(valorProd)}
                                        </div>
                                      )}
                                    </li>
                                  )
                                })}
                              </ul>
                            ) : (
                              <div className="text-sm text-amber-700 italic bg-amber-100/30 p-3 rounded-lg border border-amber-100 text-center">Nenhum descritivo de produto para esta OS.</div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="xl:col-span-2">
                      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden h-full flex flex-col print-expand">
                        <div className="p-6 border-b border-slate-100 bg-slate-50/50 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                          <div>
                            <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2 tracking-tight">
                              <Trophy className="w-6 h-6 text-yellow-500" /> Ranking de Produtos {isAdmin ? '(Global)' : '(Pessoal)'}
                            </h2>
                            <p className="text-sm text-slate-500 mt-1">Análise completa do catálogo de itens faturados no período.</p>
                          </div>
                          
                          <div className="bg-white p-1.5 rounded-xl flex gap-1 border border-slate-200 text-sm font-bold shadow-sm no-print">
                            <button 
                              onClick={() => setSortProductsBy('qtd')} 
                              className={`px-5 py-2.5 rounded-lg transition-all flex items-center gap-2 ${sortProductsBy === 'qtd' ? 'bg-purple-50 text-purple-700 border border-purple-200 shadow-sm' : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'}`}
                            >
                              <Hash className="w-4 h-4" /> Volume
                            </button>
                            <button 
                              onClick={() => setSortProductsBy('valor')} 
                              className={`px-5 py-2.5 rounded-lg transition-all flex items-center gap-2 ${sortProductsBy === 'valor' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 shadow-sm' : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'}`}
                            >
                              <DollarSign className="w-4 h-4" /> Faturamento
                            </button>
                          </div>
                        </div>
                        
                        <div className="p-6 overflow-y-auto max-h-[800px] flex-1 print-expand">
                          {sortedProdutos.length === 0 ? (
                            <div className="text-center py-20 text-slate-500 text-base font-medium">
                              <Package className="w-12 h-12 mx-auto text-slate-300 mb-4" />
                              Nenhum produto analisado ainda.<br/><span className="text-sm font-normal">Aguardando importação de OS com descrições.</span>
                            </div>
                          ) : (
                            <div className="space-y-6">
                              {sortedProdutos.map((prod, index) => (
                                <div key={index} className="flex items-center gap-5 group print:break-inside-avoid">
                                  <div className={`w-10 h-10 flex items-center justify-center rounded-2xl shrink-0 font-black text-sm border-2 shadow-sm
                                    ${index === 0 ? 'bg-yellow-100 text-yellow-600 border-yellow-300' : 
                                      index === 1 ? 'bg-slate-100 text-slate-500 border-slate-300' : 
                                      index === 2 ? 'bg-amber-100 text-amber-700 border-amber-300' : 
                                      'bg-white text-slate-400 border-slate-200 group-hover:border-slate-300 group-hover:text-slate-600'}
                                  `}>
                                    #{index + 1}
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end mb-2 gap-2">
                                      <span className="font-bold text-slate-800 text-base truncate w-full group-hover:text-purple-700 transition-colors" title={prod.nome}>{prod.nome}</span>
                                      <div className="flex items-center gap-2 shrink-0">
                                        <span className={`text-xs font-black px-2.5 py-1 rounded-lg border ${sortProductsBy === 'qtd' ? 'bg-purple-100 text-purple-700 border-purple-200 shadow-sm' : 'bg-slate-50 text-slate-500 border-slate-200'}`}>
                                          {prod.qtd} un.
                                        </span>
                                        {prod.valorTotal > 0 && (
                                          <span className={`text-xs font-black px-2.5 py-1 rounded-lg border ${sortProductsBy === 'valor' ? 'bg-emerald-100 text-emerald-700 border-emerald-200 shadow-sm' : 'bg-slate-50 text-slate-500 border-slate-200'}`}>
                                            {formatBRL(prod.valorTotal)}
                                          </span>
                                        )}
                                      </div>
                                    </div>
                                    <div className="w-full bg-slate-100/80 rounded-full h-3 overflow-hidden shadow-inner">
                                      <div 
                                        className={`h-3 rounded-full transition-all duration-1000 shadow-sm ${sortProductsBy === 'valor' ? 'bg-gradient-to-r from-emerald-400 to-teal-500' : 'bg-gradient-to-r from-purple-500 to-indigo-600'}`} 
                                        style={{ width: `${prod.percent}%` }}
                                      ></div>
                                    </div>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                  </div>
                )}
              </div>
            )}

            {/* DASHBOARD EQUIPE */}
            {activeTab === 'equipe' && (
              <div className="space-y-6 animate-in fade-in duration-300">
                {myData.length === 0 && <div className="text-center p-12 bg-white rounded-2xl border border-slate-200 text-slate-500 shadow-sm">Nenhum dado cadastrado ou atribuído a você ainda.</div>}
                {myData.length > 0 && (
                  <>
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
                      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm col-span-2 md:col-span-1 print:break-inside-avoid">
                        <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">Faturamento Líquido</p>
                        <p className="text-2xl font-black text-slate-900 tracking-tight">{formatBRL(kpis.faturamentoLiquido)}</p>
                      </div>
                      <div className="bg-white p-5 rounded-2xl border border-blue-100 shadow-sm bg-blue-50/50 print:break-inside-avoid">
                        <p className="text-[11px] font-bold text-blue-500 uppercase tracking-wider mb-1">Peças Bruto</p>
                        <p className="text-2xl font-black text-blue-900 tracking-tight">{formatBRL(kpis.totalPecasBruto)}</p>
                      </div>
                      <div className="bg-white p-5 rounded-2xl border border-emerald-100 shadow-sm bg-emerald-50/50 print:break-inside-avoid">
                        <p className="text-[11px] font-bold text-emerald-500 uppercase tracking-wider mb-1">Serviços Bruto</p>
                        <p className="text-2xl font-black text-emerald-900 tracking-tight">{formatBRL(kpis.totalServicosBruto)}</p>
                      </div>
                      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm print:break-inside-avoid">
                        <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">Ordens Emitidas</p>
                        <p className="text-2xl font-black text-slate-900 tracking-tight">{kpis.quantidadeOS} OS</p>
                      </div>
                      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm print:break-inside-avoid">
                        <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">Ticket Médio (OS)</p>
                        <p className="text-2xl font-black text-slate-900 tracking-tight">{formatBRL(kpis.faturamentoLiquido / (kpis.quantidadeOS || 1))}</p>
                      </div>
                      <div className="bg-gradient-to-br from-purple-50 to-indigo-50 p-5 rounded-2xl border border-purple-200 shadow-sm print:break-inside-avoid">
                        <p className="text-[11px] font-bold text-purple-600 uppercase tracking-wider mb-1">{isAdmin ? 'Lucro Gerado (Base)' : 'Minha Comissão'}</p>
                        <p className="text-2xl font-black text-purple-900 tracking-tight">{formatBRL(isAdmin ? kpis.lucroGeradoEquipe : kpis.minhaComissao)}</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                      {/* VENDEDORES */}
                      {(isAdmin || isVendedor) && vendedores.length > 0 && (
                        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden print-expand">
                          <div className="p-5 border-b border-slate-100 bg-slate-50/80 flex items-center justify-between">
                            <div className="flex items-center gap-2.5">
                              <div className="bg-indigo-100 p-2 rounded-xl"><Users className="w-5 h-5 text-indigo-600" /></div>
                              <h2 className="text-lg font-bold text-slate-900 tracking-tight">{isAdmin ? 'Ranking Vendedores (9%)' : 'Meu Desempenho (Vendas)'}</h2>
                            </div>
                          </div>
                          <div className="overflow-x-auto print-expand">
                            <table className="w-full text-left border-collapse">
                              <thead>
                                <tr className="bg-white border-b border-slate-100 text-slate-400 text-xs uppercase tracking-wider">
                                  <th className="p-4 font-bold">Vendedor</th>
                                  <th className="p-4 font-bold text-center">Ticket Médio</th>
                                  <th className="p-4 font-bold text-center">Margem</th>
                                  <th className="p-4 font-bold text-right">Comissão 9%</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-50">
                                {vendedores.map((v, i) => (
                                   <tr key={i} className={`transition-colors group print:break-inside-avoid ${v.nome.toLowerCase() === myLinkedName ? 'bg-indigo-50/50' : 'hover:bg-slate-50'}`}>
                                      <td className="p-4">
                                        <div className="flex items-center gap-4">
                                          <div className={`w-8 h-8 rounded-xl flex items-center justify-center font-black text-sm shrink-0 border shadow-sm ${getMedalColor(i)}`}>{i < 3 ? <Award className="w-4 h-4" /> : i + 1}</div>
                                          <div>
                                            <div className={`text-base ${v.nome.toLowerCase() === myLinkedName ? 'font-black text-indigo-900' : 'font-bold text-slate-800'}`}>{v.nome} {v.nome.toLowerCase() === myLinkedName && !isAdmin && '(Você)'}</div>
                                            <div className="text-xs text-slate-500 font-medium">{v.os} OS concluídas</div>
                                          </div>
                                        </div>
                                      </td>
                                      <td className="p-4 text-center text-sm font-semibold text-slate-600">{formatBRL(v.ticketMedio)}</td>
                                      <td className="p-4 text-center">
                                        <span className={`text-[11px] font-black px-2.5 py-1 rounded-lg border shadow-sm ${v.margemLucro >= 30 ? 'bg-green-50 text-green-700 border-green-200' : 'bg-orange-50 text-orange-700 border-orange-200'}`}>{formatPercent(v.margemLucro)}</span>
                                      </td>
                                      <td className="p-4 text-right">
                                        <div className="font-black text-indigo-600 text-lg">{formatBRL(v.comissao)}</div>
                                      </td>
                                   </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      )}

                      {/* MECÂNICOS */}
                      {(isAdmin || isMecanico) && mecanicos.length > 0 && (
                        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden print-expand">
                          <div className="p-5 border-b border-slate-100 bg-slate-50/80 flex items-center gap-2">
                            <div className="bg-emerald-100 p-2 rounded-xl"><Wrench className="w-5 h-5 text-emerald-600" /></div>
                            <h2 className="text-lg font-bold text-slate-900 tracking-tight">{isAdmin ? 'Ranking Mecânicos (15%)' : 'Meu Desempenho (Mecânico)'}</h2>
                          </div>
                          <div className="overflow-x-auto print-expand">
                            <table className="w-full text-left border-collapse">
                              <thead>
                                <tr className="bg-white border-b border-slate-100 text-slate-400 text-xs uppercase tracking-wider">
                                  <th className="p-4 font-bold">Mecânico</th>
                                  <th className="p-4 font-bold text-center">Volume Total</th>
                                  <th className="p-4 font-bold text-center">Margem</th>
                                  <th className="p-4 font-bold text-right">Comissão 15%</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-50">
                                {mecanicos.map((m, i) => (
                                  <tr key={i} className={`transition-colors print:break-inside-avoid ${m.nome.toLowerCase() === myLinkedName ? 'bg-indigo-50/50' : 'hover:bg-slate-50'}`}>
                                    <td className="p-4">
                                      <div className="flex items-center gap-4">
                                        <div className={`w-8 h-8 rounded-xl flex items-center justify-center font-black text-sm shrink-0 border shadow-sm ${getMedalColor(i)}`}>{i < 3 ? <Award className="w-4 h-4" /> : i + 1}</div>
                                        <div>
                                          <div className={`text-base ${m.nome.toLowerCase() === myLinkedName ? 'font-black text-indigo-900' : 'font-bold text-slate-800'}`}>{m.nome} {m.nome.toLowerCase() === myLinkedName && !isAdmin && '(Você)'}</div>
                                          <div className="text-xs text-slate-500 font-medium">{m.os} OS executadas</div>
                                        </div>
                                      </div>
                                    </td>
                                    <td className="p-4 text-center text-sm font-semibold text-slate-600">{formatBRL(m.vendas)}</td>
                                    <td className="p-4 text-center">
                                      <span className={`text-[11px] font-black px-2.5 py-1 rounded-lg border shadow-sm ${m.margemLucro >= 30 ? 'bg-green-50 text-green-700 border-green-200' : 'bg-orange-50 text-orange-700 border-orange-200'}`}>{formatPercent(m.margemLucro)}</span>
                                    </td>
                                    <td className="p-4 text-right">
                                      <div className="font-black text-emerald-600 text-lg">{formatBRL(m.comissao)}</div>
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* VENDAS POR OS */}
                    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden print-expand">
                        <div className="p-5 border-b border-slate-100 bg-slate-50/80">
                          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2 tracking-tight">
                            <Receipt className="w-5 h-5 text-blue-600" /> Detalhamento Transacional de Vendas
                          </h2>
                        </div>
                        <OsTable data={myData} profileRole={userProfile.role} />
                    </div>
                  </>
                )}
              </div>
            )}

            {/* EVOLUÇÃO TEMPORAL */}
            {activeTab === 'evolucao' && (
              <div className="space-y-6 animate-in fade-in duration-300">
                {myData.length === 0 && <div className="text-center p-12 bg-white rounded-2xl border border-slate-200 text-slate-500 shadow-sm">Nenhum dado cadastrado ainda.</div>}
                {myData.length > 0 && (
                  <>
                    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                      <div>
                        <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2 tracking-tight">
                            <Clock className="w-6 h-6 text-indigo-600" /> Painel Temporal de Comissões
                        </h2>
                        <p className="text-sm text-slate-500 mt-1">Acompanhe as comissões da equipe distribuídas no calendário.</p>
                      </div>
                      <div className="bg-slate-100 p-1.5 rounded-xl flex gap-1 text-sm font-bold no-print shadow-sm">
                        {[{ id: 'diario', label: 'Diário' }, { id: 'semanal', label: 'Semanal' }, { id: 'quinzenal', label: 'Quinzenal' }, { id: 'mensal', label: 'Mensal' }].map(f => (
                          <button key={f.id} onClick={() => setTimeFilter(f.id)} className={`px-5 py-2.5 rounded-lg transition-all ${timeFilter === f.id ? 'bg-white text-indigo-700 shadow-sm border border-indigo-100' : 'text-slate-500 hover:text-slate-800 hover:bg-slate-200/50'}`}>
                            {f.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                      {/* MATRIZ VENDEDORES */}
                      {(isAdmin || isVendedor) && listVendedores.length > 0 && (
                        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden print-expand">
                          <div className="p-5 border-b border-slate-100 bg-indigo-50/80">
                              <h3 className="text-lg font-bold text-indigo-900 tracking-tight flex items-center gap-2"><TrendingUp className="w-5 h-5"/> Linha do Tempo - Vendedores</h3>
                          </div>
                          <div className="overflow-x-auto print-expand">
                              <table className="w-full text-left whitespace-nowrap">
                                <thead>
                                  <tr className="bg-white text-xs uppercase tracking-wider text-slate-400 border-b border-slate-200">
                                    <th className="p-4 font-bold sticky left-0 bg-white border-r border-slate-100 z-10">Período</th>
                                    {listVendedores.map(v => <th key={v} className="p-4 font-bold text-right">{v}</th>)}
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-50 text-sm">
                                  {temporalData[timeFilter].map(p => (
                                    <tr key={p.period} className="hover:bg-slate-50 transition-colors print:break-inside-avoid">
                                        <td className="p-4 font-bold text-slate-800 sticky left-0 bg-white border-r border-slate-100 z-10 group-hover:bg-slate-50">{p.period}</td>
                                        {listVendedores.map(v => (
                                          <td key={v} className={`p-4 text-right text-base font-semibold ${v.toLowerCase() === myLinkedName ? 'bg-indigo-50/50 text-indigo-900 font-black' : 'text-indigo-600'}`}>
                                            {p.vendedores[v] ? formatBRL(p.vendedores[v]) : '-'}
                                          </td>
                                        ))}
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                          </div>
                        </div>
                      )}

                      {/* MATRIZ MECÂNICOS */}
                      {(isAdmin || isMecanico) && listMecanicos.length > 0 && (
                        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden print-expand">
                          <div className="p-5 border-b border-slate-100 bg-emerald-50/80">
                              <h3 className="text-lg font-bold text-emerald-900 tracking-tight flex items-center gap-2"><TrendingUp className="w-5 h-5"/> Linha do Tempo - Mecânicos</h3>
                          </div>
                          <div className="overflow-x-auto print-expand">
                              <table className="w-full text-left whitespace-nowrap">
                                <thead>
                                  <tr className="bg-white text-xs uppercase tracking-wider text-slate-400 border-b border-slate-200">
                                    <th className="p-4 font-bold sticky left-0 bg-white border-r border-slate-100 z-10">Período</th>
                                    {listMecanicos.map(m => <th key={m} className="p-4 font-bold text-right">{m}</th>)}
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-50 text-sm">
                                  {temporalData[timeFilter].map(p => (
                                    <tr key={p.period} className="hover:bg-slate-50 transition-colors print:break-inside-avoid">
                                        <td className="p-4 font-bold text-slate-800 sticky left-0 bg-white border-r border-slate-100 z-10 group-hover:bg-slate-50">{p.period}</td>
                                        {listMecanicos.map(m => (
                                          <td key={m} className={`p-4 text-right text-base font-semibold ${m.toLowerCase() === myLinkedName ? 'bg-emerald-50/50 text-emerald-900 font-black' : 'text-emerald-600'}`}>
                                            {p.mecanicos[m] ? formatBRL(p.mecanicos[m]) : '-'}
                                          </td>
                                        ))}
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                          </div>
                        </div>
                      )}
                    </div>
                  </>
                )}
              </div>
            )}

            {/* DRE ADMIN */}
            {activeTab === 'admin' && isAdmin && (
              <div className="space-y-6 animate-in fade-in duration-300">
                <div className="bg-slate-900 text-slate-300 p-6 rounded-2xl flex items-start gap-4 shadow-lg print:break-inside-avoid">
                  <div className="bg-amber-400/20 p-3 rounded-xl"><ShieldAlert className="w-6 h-6 text-amber-400" /></div>
                  <div>
                    <h3 className="text-white font-bold text-lg mb-1 tracking-tight">DRE Gerencial Restrita</h3>
                    <p className="text-sm text-slate-400 leading-relaxed">
                      Visão do faturamento literal exato da planilha, custo de peças (+20%), abatimento isolado de <strong className="text-slate-200">R$ 80,00 de custo operacional por OS</strong> e os pagamentos de comissão para obter o <strong className="text-emerald-400">Lucro Líquido Real da Empresa</strong>.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 md:gap-6">
                  <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm print:break-inside-avoid">
                    <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">Fat. Líquido (Planilha)</p>
                    <p className="text-2xl font-black text-slate-900 tracking-tight">{formatBRL(kpis.faturamentoLiquido)}</p>
                  </div>
                  <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm print:break-inside-avoid">
                    <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">Custo Peças +20%</p>
                    <p className="text-2xl font-black text-orange-600 tracking-tight">-{formatBRL(kpis.custoAjustado)}</p>
                  </div>
                  <div className="bg-white p-6 rounded-2xl border border-amber-200 bg-amber-50/50 shadow-sm print:break-inside-avoid">
                    <p className="text-[11px] font-bold text-amber-700 uppercase tracking-wider mb-2">Custo Op. Fixo</p>
                    <p className="text-2xl font-black text-amber-900 tracking-tight">-{formatBRL(kpis.custoOperacionalTotal)}</p>
                    <p className="text-xs text-amber-700 mt-2 font-medium bg-amber-100/50 inline-block px-2 py-0.5 rounded shadow-sm">{kpis.quantidadeOS} OS x R$ 80</p>
                  </div>
                  <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm print:break-inside-avoid">
                    <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">Pgto Comissões</p>
                    <p className="text-2xl font-black text-purple-600 tracking-tight">-{formatBRL(kpis.totalComissoes)}</p>
                  </div>
                  <div className="bg-slate-900 p-6 rounded-2xl shadow-xl text-white border border-slate-700 print:break-inside-avoid relative overflow-hidden">
                    <div className="absolute -right-4 -bottom-4 opacity-10"><DollarSign className="w-24 h-24"/></div>
                    <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2 relative z-10">Lucro Empresa</p>
                    <p className="text-3xl font-black text-emerald-400 tracking-tight relative z-10">{formatBRL(kpis.lucroEmpresa)}</p>
                  </div>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden print-expand">
                    <div className="p-5 border-b border-slate-100 bg-slate-50/80">
                      <h2 className="text-lg font-bold text-slate-900 tracking-tight flex items-center gap-2"><Lock className="w-5 h-5 text-slate-500"/> Auditoria Completa de Vendas</h2>
                    </div>
                    <OsTable data={rawData} profileRole={userProfile.role} />
                </div>
              </div>
            )}

            {/* GESTÃO DE USUÁRIOS ADMIN */}
            {activeTab === 'usuarios' && isAdmin && (
              <div className="space-y-6 animate-in fade-in duration-300 no-print">
                 <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    
                    {/* FORMULÁRIO DE CADASTRO/EDIÇÃO */}
                    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 md:p-8 lg:col-span-1 h-fit flex flex-col gap-6">
                      
                      {/* SUGESTÕES INTELIGENTES */}
                      {nomesPendentes.length > 0 && !editingUserId && (
                        <div className="bg-blue-50 border border-blue-200 p-5 rounded-2xl shadow-sm">
                          <h3 className="text-sm font-bold text-blue-900 mb-2 flex items-center gap-2">
                            <Sparkles className="w-4 h-4 text-blue-600" /> Detetados nas Planilhas
                          </h3>
                          <p className="text-[11px] text-blue-700/80 mb-4 leading-relaxed font-medium">
                            Estes nomes não têm acesso. Clique num deles para preencher o cadastro com o vínculo exato:
                          </p>
                          <div className="flex flex-wrap gap-2">
                            {nomesPendentes.map(nome => (
                              <button 
                                key={nome}
                                type="button"
                                onClick={() => setNovoUsuario({...novoUsuario, nome: nome.split(' ')[0], linkedName: nome, role: 'vendedor'})}
                                className="text-[11px] font-bold bg-white border border-blue-200 text-blue-700 hover:bg-blue-600 hover:text-white px-3 py-1.5 rounded-lg transition-all shadow-sm"
                              >
                                + {nome}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      <div>
                        <h2 className="text-xl font-bold text-slate-900 mb-6 flex items-center gap-2 tracking-tight">
                          {editingUserId ? <Edit className="w-6 h-6 text-amber-500"/> : <UserPlus className="w-6 h-6 text-emerald-500"/>} 
                          {editingUserId ? 'Editar Colaborador' : 'Novo Colaborador'}
                        </h2>
                        <form onSubmit={handleAddOrEditUser} className="space-y-5">
                          
                          <div>
                            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Perfil no Sistema</label>
                            <select value={novoUsuario.role} onChange={e => setNovoUsuario({...novoUsuario, role: e.target.value})} className="w-full p-3.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none bg-slate-50 hover:bg-white font-medium text-slate-800 transition-colors shadow-sm">
                              <option value="vendedor">Vendedor</option>
                              <option value="mecanico">Mecânico</option>
                              <option value="admin">Administrador Geral</option>
                            </select>
                          </div>

                          <div>
                            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Nome de Login (Acesso)</label>
                            <input type="text" required value={novoUsuario.nome} onChange={e => setNovoUsuario({...novoUsuario, nome: e.target.value})} className="w-full p-3.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none bg-slate-50 hover:bg-white font-medium text-slate-800 transition-colors shadow-sm" placeholder="Ex: joao.silva" />
                          </div>

                          <div>
                            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Senha</label>
                            <input type="text" required value={novoUsuario.senha} onChange={e => setNovoUsuario({...novoUsuario, senha: e.target.value})} className="w-full p-3.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none bg-slate-50 hover:bg-white font-medium text-slate-800 transition-colors shadow-sm" placeholder="Senha segura" />
                          </div>

                          {novoUsuario.role !== 'admin' && (
                            <div className="bg-emerald-50/50 p-5 rounded-2xl border border-emerald-100 shadow-sm">
                              <label className="block text-xs font-black text-emerald-800 uppercase tracking-wider mb-2">Nome na Planilha (Vínculo)</label>
                              <input 
                                type="text" 
                                list="nomes-no-sistema" 
                                placeholder="Idêntico ao ficheiro CSV"
                                value={novoUsuario.linkedName} 
                                onChange={e => setNovoUsuario({...novoUsuario, linkedName: e.target.value})} 
                                className="w-full p-3.5 border border-emerald-300 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none bg-white text-emerald-900 font-bold shadow-sm"
                              />
                              <datalist id="nomes-no-sistema">
                                {nomesNoSistema.map(nome => <option key={nome} value={nome} />)}
                              </datalist>
                              <p className="text-[10px] text-emerald-700/80 mt-3 font-medium leading-relaxed">
                                Fundamental: Se este nome não for idêntico ao da planilha, as comissões não aparecerão no dashboard do utilizador.
                              </p>
                            </div>
                          )}

                          <div className="flex gap-3 pt-4">
                            <button type="submit" className={`flex-1 text-white font-bold py-3.5 rounded-xl transition-all shadow-md flex justify-center items-center gap-2 ${editingUserId ? 'bg-amber-500 hover:bg-amber-600' : 'bg-emerald-600 hover:bg-emerald-700'}`}>
                              {editingUserId ? <><RefreshCw className="w-4 h-4"/> Atualizar</> : <><UserPlus className="w-4 h-4"/> Guardar</>}
                            </button>
                            {editingUserId && (
                              <button type="button" onClick={cancelEdit} className="bg-slate-100 text-slate-600 border border-slate-200 hover:bg-slate-200 font-bold py-3.5 px-6 rounded-xl transition-colors">
                                Cancelar
                              </button>
                            )}
                          </div>
                        </form>
                      </div>
                    </div>

                    {/* LISTA DE USUÁRIOS */}
                    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden lg:col-span-2 flex flex-col">
                      <div className="p-6 border-b border-slate-100 bg-slate-50/80 flex justify-between items-center">
                        <div>
                          <h2 className="text-xl font-bold text-slate-900 tracking-tight">Utilizadores Ativos</h2>
                          <p className="text-sm text-slate-500 mt-1">Gerencie quem tem acesso ao sistema de comissões.</p>
                        </div>
                        <span className="text-xs font-black bg-emerald-100 text-emerald-700 px-4 py-1.5 rounded-lg border border-emerald-200 shadow-sm">{dbUsers.length} Registados</span>
                      </div>
                      <div className="overflow-x-auto flex-1">
                        <table className="w-full text-left">
                          <thead>
                            <tr className="bg-white border-b border-slate-100 text-slate-400 text-xs uppercase tracking-wider">
                              <th className="p-5 font-bold">Autenticação (Login)</th>
                              <th className="p-5 font-bold">Vínculo de Dados</th>
                              <th className="p-5 font-bold">Perfil</th>
                              <th className="p-5 font-bold text-right">Ação</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-50">
                            {dbUsers.map(u => (
                              <tr key={u.id} className="hover:bg-slate-50/80 transition-colors group">
                                <td className="p-5">
                                  <div className="font-bold text-slate-800 text-base flex items-center gap-3">
                                    <div className="bg-slate-100 p-2 rounded-lg text-slate-500 group-hover:bg-blue-100 group-hover:text-blue-600 transition-colors shadow-sm"><UserCircle className="w-5 h-5"/></div>
                                    {u.nome}
                                  </div>
                                  <div className="text-slate-400 font-mono text-[11px] ml-12 mt-1 bg-slate-100 w-fit px-2 py-0.5 rounded">Senha: {u.senha}</div>
                                </td>
                                <td className="p-5 text-slate-700 text-sm font-semibold">
                                  {u.role === 'admin' ? (
                                    <span className="text-slate-400 italic text-xs font-medium">Acesso Global (Sem Filtro)</span>
                                  ) : (
                                    <div className="flex items-center gap-2"><FileSpreadsheet className="w-4 h-4 text-emerald-500"/> {u.linkedName || u.nome}</div>
                                  )}
                                </td>
                                <td className="p-5">
                                  <span className={`text-[11px] font-black px-3 py-1.5 rounded-lg border shadow-sm ${u.role === 'admin' ? 'bg-purple-50 text-purple-700 border-purple-200' : u.role === 'mecanico' ? 'bg-slate-50 text-slate-700 border-slate-200' : 'bg-blue-50 text-blue-700 border-blue-200'}`}>
                                    {u.role.toUpperCase()}
                                  </span>
                                </td>
                                <td className="p-5 text-right">
                                  <div className="flex justify-end gap-2">
                                    <button onClick={() => handleEditClick(u)} className="text-blue-600 hover:text-blue-800 bg-blue-50 hover:bg-blue-100 p-2.5 rounded-xl transition-colors border border-transparent hover:border-blue-200 shadow-sm" title="Editar Utilizador">
                                      <Edit className="w-4 h-4" />
                                    </button>
                                    <button onClick={() => handleDeleteUser(u.id)} className="text-red-500 hover:text-red-700 bg-red-50 hover:bg-red-100 p-2.5 rounded-xl transition-colors border border-transparent hover:border-red-200 shadow-sm" title="Excluir Acesso">
                                      <Trash className="w-4 h-4" />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            ))}
                            {dbUsers.length === 0 && (
                               <tr><td colSpan="4" className="p-12 text-center text-slate-500">Nenhum utilizador registado. O acesso master padrão ("admin" / "admin") atua como emergência.</td></tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                 </div>
              </div>
            )}

            {/* CONFIGURAÇÕES ADMIN */}
            {activeTab === 'configuracoes' && isAdmin && (
              <div className="space-y-6 animate-in fade-in duration-300 no-print">
                 <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    
                    {/* BASE DE PLANILHAS */}
                    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden h-fit">
                      <div className="p-6 border-b border-slate-100 bg-slate-50/80">
                        <h2 className="text-xl font-bold text-slate-900 flex items-center gap-3 tracking-tight"><Database className="w-6 h-6 text-blue-600"/> Base de Planilhas</h2>
                        <p className="text-sm text-slate-500 mt-1">Gira os ficheiros CSV que alimentam o motor de cálculo do sistema.</p>
                      </div>
                      <div className="p-6">
                        {uploadedFiles.length === 0 ? (
                          <div className="text-center bg-slate-50 border border-dashed border-slate-200 rounded-2xl p-10 text-slate-500 text-sm font-medium">Nenhum ficheiro carregado na nuvem.</div>
                        ) : (
                          <div className="space-y-3 max-h-96 overflow-y-auto pr-2">
                            {uploadedFiles.map(file => (
                              <div key={file} className="flex items-center justify-between p-4 border border-slate-200 rounded-xl bg-white hover:bg-slate-50 transition-colors shadow-sm">
                                <span className="font-bold text-slate-700 text-sm truncate max-w-[200px] sm:max-w-xs">{file}</span>
                                <button 
                                  onClick={() => exportDataCSV(rawData.filter(d => d.arquivo === file), `backup_${file}`)}
                                  className="text-blue-700 font-bold text-xs flex items-center gap-1.5 bg-blue-50 border border-blue-100 hover:bg-blue-100 px-3 py-2 rounded-lg transition-colors"
                                >
                                  <Download className="w-4 h-4"/> Download
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                        <button onClick={exportAllToCSV} className="w-full mt-6 bg-slate-900 hover:bg-slate-800 text-white font-bold py-3.5 rounded-xl transition-colors flex items-center justify-center gap-2 shadow-md">
                          <Download className="w-5 h-5"/> Fazer Backup Geral (CSV)
                        </button>
                      </div>
                    </div>

                    {/* ZONA DE PERIGO */}
                    <div className="bg-white rounded-2xl shadow-sm border border-red-200 overflow-hidden h-fit">
                      <div className="p-6 border-b border-red-100 bg-red-50/50">
                        <h2 className="text-xl font-bold text-red-700 flex items-center gap-3 tracking-tight"><AlertTriangle className="w-6 h-6"/> Zona de Perigo</h2>
                        <p className="text-sm text-red-600/80 mt-1 font-medium">Apagar a base de dados elimina todos os cálculos do mês em curso.</p>
                      </div>
                      <div className="p-6">
                        {!showClearConfirm ? (
                          <button 
                            onClick={() => setShowClearConfirm(true)} 
                            className="w-full bg-white text-red-600 border-2 border-red-200 hover:bg-red-50 font-black py-4 rounded-xl transition-colors flex items-center justify-center gap-2 shadow-sm"
                          >
                            <Trash2 className="w-5 h-5"/> Purgar Todas as Planilhas
                          </button>
                        ) : (
                          <div className="bg-red-50 border border-red-200 p-5 rounded-2xl space-y-5 animate-in fade-in shadow-inner">
                            <p className="text-sm text-red-800 font-bold leading-relaxed">Atenção! Esta ação é destrutiva e afeta a nuvem instantaneamente. Para confirmar, digite <strong>confirma</strong> abaixo:</p>
                            <input 
                              type="text" 
                              placeholder="Digite confirma..."
                              value={confirmDeleteText} 
                              onChange={(e) => setConfirmDeleteText(e.target.value)}
                              className="w-full p-3.5 border border-red-300 rounded-xl focus:ring-2 focus:ring-red-500 outline-none text-red-900 font-bold placeholder-red-300 bg-white shadow-sm"
                            />
                            <div className="flex gap-3">
                              <button 
                                onClick={() => { setShowClearConfirm(false); setConfirmDeleteText(''); }} 
                                className="flex-1 bg-white text-slate-700 border border-slate-300 hover:bg-slate-100 font-bold py-3.5 rounded-xl transition-colors shadow-sm"
                              >
                                Cancelar
                              </button>
                              <button 
                                disabled={confirmDeleteText.toLowerCase() !== 'confirma'}
                                onClick={clearData} 
                                className="flex-1 bg-red-600 text-white disabled:bg-red-300 disabled:cursor-not-allowed hover:bg-red-700 font-bold py-3.5 rounded-xl transition-all flex items-center justify-center gap-2 shadow-sm"
                              >
                                <Trash2 className="w-5 h-5"/> Purgar
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>

                 </div>
              </div>
            )}
            
          </main>
        </div>
      </div>
    </>
  );
}
