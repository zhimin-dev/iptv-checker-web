import React, { useEffect, useState } from 'react';
import {
    Alert, Box, Button, Card, CardContent, Chip, FormControlLabel, Paper, Stack,
    Switch, Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
    TextField, Typography,
} from '@mui/material';
import { ApiTaskService } from '../../services/apiTaskService';

const service = new ApiTaskService();
const defaults = { xtream_enabled: false, hdhr_enabled: false, username: '', password: '' };

export default function CompatSettings() {
    const [config, setConfig] = useState(defaults);
    const [channels, setChannels] = useState([]);
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');
    const origin = window.location.origin;

    const load = async () => {
        try {
            const [configData, channelData] = await Promise.all([
                service.getCompatConfig(),
                service.getCompatChannels(),
            ]);
            setConfig({ ...defaults, ...configData });
            setChannels(channelData.list || []);
        } catch (e) {
            setError(e.message || '读取兼容配置失败');
        }
    };

    useEffect(() => {
        load();
    }, []);

    const update = (field, value) => setConfig((current) => ({ ...current, [field]: value }));
    const save = async () => {
        setError('');
        setMessage('');
        try {
            await service.saveCompatConfig(config);
            setMessage('配置已保存，接口立即生效');
        } catch (e) {
            setError(e.response?.data?.msg || e.message || '保存失败');
        }
    };

    return (
        <Box sx={{ p: 3, maxWidth: 1200 }}>
            <Typography variant="h5">播放器兼容服务</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                将最近一次成功检查的频道按健康分去重选源，提供给 Xtream Codes 或 HDHomeRun 客户端。两个服务默认关闭。
            </Typography>
            {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
            {message && <Alert severity="success" sx={{ mb: 2 }}>{message}</Alert>}
            <Stack spacing={2}>
                <Card>
                    <CardContent>
                        <FormControlLabel
                            control={<Switch checked={config.xtream_enabled} onChange={(e) => update('xtream_enabled', e.target.checked)} />}
                            label="启用 Xtream Codes 兼容接口"
                        />
                        <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} sx={{ my: 2 }}>
                            <TextField label="用户名" value={config.username} onChange={(e) => update('username', e.target.value)} />
                            <TextField label="密码" type="password" value={config.password} onChange={(e) => update('password', e.target.value)} />
                        </Stack>
                        <Typography variant="body2">播放器地址：{origin}/xtream/player_api.php</Typography>
                        <Typography variant="body2">EPG：{origin}/xtream/xmltv.php?username={config.username}&password={config.password}</Typography>
                        <Typography variant="caption" color="text.secondary">支持直播分类、直播列表、账号信息和 XMLTV；电影与剧集返回空列表。</Typography>
                    </CardContent>
                </Card>
                <Card>
                    <CardContent>
                        <FormControlLabel
                            control={<Switch checked={config.hdhr_enabled} onChange={(e) => update('hdhr_enabled', e.target.checked)} />}
                            label="启用 HDHomeRun 兼容接口"
                        />
                        <Typography variant="body2" sx={{ mt: 1 }}>手动添加设备地址：{origin}/hdhr/discover.json</Typography>
                        <Typography variant="body2">频道列表：{origin}/hdhr/lineup.json</Typography>
                        <Typography variant="caption" color="text.secondary">当前提供 HTTP 发现和播放接口；媒体中心不能自动发现时，请使用手动设备地址。</Typography>
                    </CardContent>
                </Card>
                <Button variant="contained" onClick={save} sx={{ alignSelf: 'flex-start' }}>保存配置</Button>
                <Paper sx={{ p: 2 }}>
                    <Stack direction="row" justifyContent="space-between" alignItems="center">
                        <Typography variant="h6">发布频道预览（{channels.length}）</Typography>
                        <Button onClick={load}>刷新</Button>
                    </Stack>
                    <TableContainer sx={{ maxHeight: 420, mt: 1 }}>
                        <Table size="small" stickyHeader>
                            <TableHead><TableRow><TableCell>ID</TableCell><TableCell>频道</TableCell><TableCell>分组</TableCell><TableCell>健康分</TableCell></TableRow></TableHead>
                            <TableBody>
                                {channels.map((channel) => <TableRow key={channel.id}>
                                    <TableCell>{channel.id}</TableCell><TableCell>{channel.name}</TableCell>
                                    <TableCell>{channel.group || '-'}</TableCell><TableCell><Chip size="small" label={channel.health_score} /></TableCell>
                                </TableRow>)}
                                {channels.length === 0 && <TableRow><TableCell colSpan={4} align="center">暂无已发布频道，请先完成一次检查</TableCell></TableRow>}
                            </TableBody>
                        </Table>
                    </TableContainer>
                </Paper>
            </Stack>
        </Box>
    );
}
