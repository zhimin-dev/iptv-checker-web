import React, { useCallback, useEffect, useState } from 'react';
import {
    Alert, Box, Button, Card, CardContent, Chip, Grid, IconButton, LinearProgress, MenuItem,
    Paper, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
    TextField, Typography,
} from '@mui/material';
import RefreshIcon from '@mui/icons-material/Refresh';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import { ApiTaskService } from '../../services/apiTaskService';

const service = new ApiTaskService();
const fmtTime = (value) => value ? new Date(value * 1000).toLocaleString() : '-';
const scoreColor = (score) => score >= 70 ? 'success' : score >= 40 ? 'warning' : 'error';

export default function HealthPage() {
    const [summary, setSummary] = useState({});
    const [rows, setRows] = useState([]);
    const [keyword, setKeyword] = useState('');
    const [status, setStatus] = useState('all');
    const [newUrl, setNewUrl] = useState('');
    const [favourites, setFavourites] = useState(new Set());
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const load = useCallback(async (search = keyword, filter = status) => {
        setLoading(true);
        setError('');
        try {
            const [summaryData, sourceData, favouriteData] = await Promise.all([
                service.getHealthSummary(),
                service.getHealthSources(search, filter),
                service.getFavouriteChannels(0, 1000),
            ]);
            setSummary(summaryData);
            setRows(sourceData.list || []);
            setFavourites(new Set((favouriteData.list || []).map((item) => item.url)));
        } catch (e) {
            setError(e.message || '获取健康数据失败');
        } finally {
            setLoading(false);
        }
    }, [keyword, status]);

    useEffect(() => {
        load('');
    }, []);

    const clear = async () => {
        if (!window.confirm('确定清空全部源健康历史吗？')) return;
        await service.clearHealthSources();
        await load('');
    };

    const toggleBlacklist = async (row) => {
        try {
            await service.setHealthBlacklist(row.url, !row.blacklisted);
            await load();
        } catch (e) {
            setError(e.message || '更新屏蔽状态失败');
        }
    };

    const addFavourite = async (row) => {
        try {
            await service.addFavouriteChannel(row.name, row.url);
            setFavourites((current) => new Set([...current, row.url]));
        } catch (e) {
            setError(e.message || '收藏失败');
        }
    };

    const addManual = async () => {
        const url = newUrl.trim();
        if (!url) return;
        try {
            await service.setHealthBlacklist(url, true);
            setNewUrl('');
            setStatus('blacklisted');
            await load('', 'blacklisted');
        } catch (e) {
            setError(e.message || '添加屏蔽失败');
        }
    };

    return (
        <Box sx={{ p: 3 }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
                <Box>
                    <Typography variant="h5">源健康中心</Typography>
                    <Typography variant="body2" color="text.secondary">
                        评分综合近期成功率、平均延迟、最近可用时间和连续成功次数；最快源筛选优先使用健康分。
                    </Typography>
                </Box>
                <Stack direction="row" spacing={1}>
                    <Button startIcon={<RefreshIcon />} onClick={() => load()}>刷新</Button>
                    <Button color="error" startIcon={<DeleteOutlineIcon />} onClick={clear}>清空历史</Button>
                </Stack>
            </Stack>
            <Grid container spacing={2} sx={{ mb: 2 }}>
                <Grid item xs={12} md={3}><Card><CardContent>
                    <Typography color="text.secondary">跟踪源</Typography><Typography variant="h4">{summary.total || 0}</Typography>
                </CardContent></Card></Grid>
                <Grid item xs={12} md={3}><Card><CardContent>
                    <Typography color="text.secondary">健康源（评分 ≥ 70）</Typography><Typography variant="h4">{summary.healthy || 0}</Typography>
                </CardContent></Card></Grid>
                <Grid item xs={12} md={3}><Card><CardContent>
                    <Typography color="text.secondary">累计成功率</Typography><Typography variant="h4">{((summary.success_rate || 0) * 100).toFixed(1)}%</Typography>
                </CardContent></Card></Grid>
                <Grid item xs={12} md={3}><Card><CardContent>
                    <Typography color="text.secondary">已屏蔽</Typography><Typography variant="h4">{summary.blacklisted || 0}</Typography>
                </CardContent></Card></Grid>
            </Grid>
            <Stack direction="row" spacing={1} sx={{ mb: 2 }}>
                <TextField size="small" fullWidth label="手动屏蔽播放地址" value={newUrl}
                    onChange={(e) => setNewUrl(e.target.value)} placeholder="http://.../channel.m3u8" />
                <Button variant="outlined" color="error" onClick={addManual}>添加屏蔽</Button>
            </Stack>
            <Stack direction="row" spacing={1} sx={{ mb: 2 }}>
                <TextField size="small" fullWidth label="按频道或 URL 搜索" value={keyword}
                    onChange={(e) => setKeyword(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && load()} />
                <TextField select size="small" label="状态" value={status} sx={{ width: 150 }}
                    onChange={(e) => { setStatus(e.target.value); load(keyword, e.target.value); }}>
                    <MenuItem value="all">全部</MenuItem><MenuItem value="healthy">健康</MenuItem>
                    <MenuItem value="issues">异常</MenuItem><MenuItem value="blacklisted">已屏蔽</MenuItem>
                </TextField>
                <Button variant="contained" onClick={() => load()}>搜索</Button>
            </Stack>
            {loading && <LinearProgress />}
            {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
            <TableContainer component={Paper} sx={{ maxHeight: '65vh' }}>
                <Table stickyHeader size="small">
                    <TableHead><TableRow>
                        <TableCell>频道 / URL</TableCell><TableCell>健康分</TableCell><TableCell align="right">成功率</TableCell>
                        <TableCell align="right">平均延迟</TableCell><TableCell align="right">检测次数</TableCell>
                        <TableCell>最后成功</TableCell><TableCell>最后检测</TableCell><TableCell>状态 / 操作</TableCell>
                    </TableRow></TableHead>
                    <TableBody>
                        {rows.map((row) => (
                            <TableRow key={row.url} hover>
                                <TableCell sx={{ maxWidth: 360 }}>
                                    <Typography variant="body2">{row.name || '-'}</Typography>
                                    <Typography variant="caption" color="text.secondary" sx={{ wordBreak: 'break-all' }}>{row.url}</Typography>
                                </TableCell>
                                <TableCell><Chip size="small" color={scoreColor(row.score)} label={row.score} /></TableCell>
                                <TableCell align="right">{(row.success_rate * 100).toFixed(1)}%</TableCell>
                                <TableCell align="right">{row.average_delay_ms} ms</TableCell>
                                <TableCell align="right">{row.attempts}（{row.successes}/{row.failures}）</TableCell>
                                <TableCell>{fmtTime(row.last_success_at)}</TableCell>
                                <TableCell>{fmtTime(row.last_checked_at)}</TableCell>
                                <TableCell>
                                    <Stack direction="row" spacing={1} alignItems="center">
                                        {row.blacklisted ? <Chip size="small" color="error" label={row.manual_blacklisted ? '手动屏蔽' : '自动屏蔽'} /> : <Chip size="small" variant="outlined" label="正常" />}
                                        <Button size="small" color={row.blacklisted ? 'success' : 'error'} onClick={() => toggleBlacklist(row)}>
                                            {row.blacklisted ? '恢复' : '屏蔽'}
                                        </Button>
                                        <Button size="small" disabled={favourites.has(row.url)} onClick={() => addFavourite(row)}>
                                            {favourites.has(row.url) ? '已收藏' : '收藏'}
                                        </Button>
                                    </Stack>
                                </TableCell>
                            </TableRow>
                        ))}
                        {!loading && rows.length === 0 && <TableRow><TableCell colSpan={8} align="center">暂无健康记录，运行检查任务后自动生成</TableCell></TableRow>}
                    </TableBody>
                </Table>
            </TableContainer>
        </Box>
    );
}
