import React, { useEffect, useState } from 'react';
import {
    Alert, Box, Button, Card, CardContent, Chip, CircularProgress, Dialog,
    DialogActions, DialogContent, DialogTitle, Paper, Stack, Table, TableBody,
    TableCell, TableContainer, TableHead, TableRow, Typography,
} from '@mui/material';
import DownloadIcon from '@mui/icons-material/Download';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import RefreshIcon from '@mui/icons-material/Refresh';
import { ApiTaskService } from '../../services/apiTaskService';

const service = new ApiTaskService();
const fmtTime = (value) => value ? new Date(value * 1000).toLocaleString() : '-';

export default function DiagnosticsPage() {
    const [rows, setRows] = useState([]);
    const [loading, setLoading] = useState(false);
    const [analyzing, setAnalyzing] = useState('');
    const [analysis, setAnalysis] = useState(null);
    const [error, setError] = useState('');

    const load = async () => {
        setLoading(true);
        try {
            const data = await service.getDiagnostics();
            setRows(data.list || []);
        } catch (e) {
            setError(e.message || '读取诊断日志失败');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        load();
    }, []);

    const analyze = async (file) => {
        setAnalyzing(file);
        setError('');
        try {
            const data = await service.analyzeDiagnostic(file);
            setAnalysis(data);
        } catch (e) {
            setError(e.response?.data?.msg || e.message || 'AI 解读失败');
        } finally {
            setAnalyzing('');
        }
    };

    return (
        <Box sx={{ p: 3 }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
                <Box>
                    <Typography variant="h5">检查诊断包</Typography>
                    <Typography variant="body2" color="text.secondary">
                        每次检查单独保存配置和请求日志。下载后可直接反馈；URL 中的用户名、密码和常见令牌参数已脱敏。
                    </Typography>
                </Box>
                <Button startIcon={<RefreshIcon />} onClick={load}>刷新</Button>
            </Stack>
            {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
            <TableContainer component={Paper}>
                <Table size="small">
                    <TableHead><TableRow>
                        <TableCell>生成时间</TableCell><TableCell>日志文件</TableCell><TableCell>大小</TableCell><TableCell>操作</TableCell>
                    </TableRow></TableHead>
                    <TableBody>
                        {rows.map((row) => <TableRow key={row.file}>
                            <TableCell>{fmtTime(row.modified_at)}</TableCell>
                            <TableCell>{row.file}</TableCell>
                            <TableCell>{(row.size / 1024).toFixed(1)} KB</TableCell>
                            <TableCell>
                                <Stack direction="row" spacing={1}>
                                    <Button size="small" startIcon={<DownloadIcon />} component="a" href={`/api/diagnostics/download/${row.file}`}>日志</Button>
                                    <Button size="small" startIcon={<DownloadIcon />} component="a" href={`/api/diagnostics/download/${row.config}`}>配置</Button>
                                    <Button size="small" startIcon={analyzing === row.file ? <CircularProgress size={14} /> : <AutoAwesomeIcon />}
                                        disabled={!!analyzing} onClick={() => analyze(row.file)}>AI 解读</Button>
                                </Stack>
                            </TableCell>
                        </TableRow>)}
                        {!loading && rows.length === 0 && <TableRow><TableCell colSpan={4} align="center">暂无诊断包，运行一次检查后自动生成</TableCell></TableRow>}
                    </TableBody>
                </Table>
            </TableContainer>
            <Dialog open={!!analysis} onClose={() => setAnalysis(null)} maxWidth="md" fullWidth>
                <DialogTitle>AI 检查建议</DialogTitle>
                <DialogContent dividers>
                    {analysis && <>
                        <Typography variant="subtitle1" fontWeight={600}>{analysis.summary}</Typography>
                        <Typography variant="subtitle2" sx={{ mt: 2 }}>可能原因</Typography>
                        {(analysis.possible_causes || []).map((cause, index) => <Typography key={index} variant="body2">• {cause}</Typography>)}
                        <Typography variant="subtitle2" sx={{ mt: 2 }}>建议调整</Typography>
                        <Stack spacing={1} sx={{ mt: 1 }}>
                            {(analysis.suggestions || []).map((item, index) => <Card key={index} variant="outlined"><CardContent>
                                <Chip size="small" label={item.setting} sx={{ mb: 1 }} />
                                <Typography variant="body2">当前：{item.current || '未知'} → 建议：{item.recommended}</Typography>
                                <Typography variant="caption" color="text.secondary">{item.reason}</Typography>
                            </CardContent></Card>)}
                        </Stack>
                        <Alert severity="info" sx={{ mt: 2 }}>{analysis.retry}</Alert>
                    </>}
                </DialogContent>
                <DialogActions><Button onClick={() => setAnalysis(null)}>关闭</Button></DialogActions>
            </Dialog>
        </Box>
    );
}
